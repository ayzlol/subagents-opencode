#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);

function flag(name) {
  return args.includes(name);
}

function value(name, fallback = "") {
  const i = args.indexOf(name);
  if (i === -1) return fallback;
  return args[i + 1] ?? fallback;
}

if (flag("--help") || flag("-h")) {
  console.log(`Usage: node installer/server.mjs [options]\n\nOptions:\n  --port N      Port to bind (default: random free port)\n  --no-open     Do not open the browser automatically\n  --root DIR    Project root containing install.sh (default: repo root)\n  -h, --help    Show this help`);
  process.exit(0);
}

const ROOT = path.resolve(value("--root", path.resolve(__dirname, "..")));
const INSTALL_SH = path.join(ROOT, "install.sh");
const PORT_ARG = Number(value("--port", "0"));
const NO_OPEN = flag("--no-open");
const HOST = "127.0.0.1";
const TOKEN = randomBytes(32).toString("hex");
const COOKIE_NAME = "subagents_installer";
const MAX_RUNTIME_MS = 20 * 60 * 1000;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

const clients = new Set();
let job = null;
let lastDone = null;
let lastPrefix = defaultPrefix();

function expandHome(input) {
  if (!input) return input;
  if (input === "~") return os.homedir();
  if (input.startsWith("~/") || input.startsWith("~\\")) return path.join(os.homedir(), input.slice(2));
  return input;
}

function defaultPrefix() {
  return path.join(os.homedir(), ".local", "share", "opencode-subagents");
}

function normalizePrefix(input) {
  const raw = String(input || "").trim();
  const expanded = expandHome(raw || defaultPrefix());
  if (!expanded) throw new Error("Install location is required.");
  if (expanded.includes("\0")) throw new Error("Install location is invalid.");
  const rawParts = expanded.split(/[\\/]+/);
  if (rawParts.includes("..")) throw new Error("Install location must not contain '..'.");
  if (!path.isAbsolute(expanded)) throw new Error("Install location must be an absolute path.");
  const normalized = path.normalize(expanded);
  const parts = normalized.split(path.sep);
  if (parts.includes("..")) throw new Error("Install location must not contain '..'.");
  return normalized;
}

function send(res, status, body, headers = {}) {
  const data = typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": typeof body === "object" && !Buffer.isBuffer(body) ? "application/json; charset=utf-8" : "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(data);
}

function sendJson(res, status, payload) {
  send(res, status, payload, { "Content-Type": "application/json; charset=utf-8" });
}

function notFound(res) {
  send(res, 404, "Not found");
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error("Request body too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function hostAllowed(req) {
  const host = req.headers.host || "";
  return host === `${HOST}:${server.address().port}` || host === `localhost:${server.address().port}` || host === `${HOST}:${server.address().port}`;
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return false;
  const allowed = new Set([
    `http://${HOST}:${server.address().port}`,
    `http://localhost:${server.address().port}`,
  ]);
  return allowed.has(origin);
}

function isAuthed(req) {
  const cookies = parseCookies(req);
  return cookies[COOKIE_NAME] === TOKEN;
}

function requireAuth(req, res) {
  if (!hostAllowed(req)) {
    send(res, 403, "Forbidden host.");
    return false;
  }
  if (!isAuthed(req)) {
    send(res, 403, "Unauthorized.");
    return false;
  }
  return true;
}

function requireApiAuth(req, res) {
  if (!requireAuth(req, res)) return false;
  if ((req.method === "POST" || req.method === "PUT" || req.method === "DELETE") && !originAllowed(req)) {
    send(res, 403, "Forbidden origin.");
    return false;
  }
  return true;
}

function stripAnsi(text) {
  return String(text).replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, "").replace(/\x1B\][^\x07]*(?:\x07|\x1B\\)/g, "");
}

function sseHeaders() {
  return {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-store, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
  };
}

function sseSend(res, event, data) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function broadcast(event, data) {
  for (const res of clients) {
    try { sseSend(res, event, data); } catch {}
  }
}

function commandExists(cmd) {
  const which = process.platform === "win32" ? "where" : "which";
  const r = spawnSync(which, [cmd], { stdio: "ignore" });
  return r.status === 0;
}

function detectOpencode() {
  return commandExists("opencode");
}

function safeReadJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function hasPlugin(file, prefix) {
  const data = safeReadJson(file);
  return !!(data && Array.isArray(data.plugin) && data.plugin.includes(prefix));
}

async function detectInstalled(prefix) {
  try {
    const pkgPath = path.join(prefix, "package.json");
    const pkg = JSON.parse(await fs.readFile(pkgPath, "utf8"));
    const gui = existsSync(path.join(prefix, "dist", "gui.cjs"));
    return pkg && pkg.name === "opencode-subagents" && gui;
  } catch {
    return false;
  }
}

async function getState() {
  const prefix = job?.prefix || lastPrefix || defaultPrefix();
  const configDir = process.env.OPENCODE_CONFIG_DIR || path.join(os.homedir(), ".config", "opencode");
  const opencodeJson = path.join(configDir, "opencode.json");
  const tuiJson = path.join(configDir, "tui.json");
  const installed = await detectInstalled(prefix);

  return {
    platform: process.platform,
    arch: process.arch,
    node: process.version,
    opencode: detectOpencode(),
    version: safeReadJson(path.join(ROOT, "package.json"))?.version || null,
    root: ROOT,
    prefix,
    installed,
    busy: !!job,
    job: job ? { id: job.id, action: job.action, startedAt: job.startedAt } : null,
    lastDone,
    configs: [
      { path: opencodeJson, exists: existsSync(opencodeJson), hasPlugin: hasPlugin(opencodeJson, prefix) },
      { path: tuiJson, exists: existsSync(tuiJson), hasPlugin: hasPlugin(tuiJson, prefix) },
    ],
  };
}

async function broadcastState() {
  broadcast("state", await getState());
}

function openBrowser(url) {
  if (NO_OPEN) {
    console.log(`Open: ${url}`);
    return;
  }

  let cmd;
  let cmdArgs;
  if (process.platform === "darwin") {
    cmd = "open";
    cmdArgs = [url];
  } else if (process.platform === "win32") {
    cmd = "cmd";
    cmdArgs = ["/c", "start", "", url];
  } else {
    cmd = "xdg-open";
    cmdArgs = [url];
  }

  try {
    const child = spawn(cmd, cmdArgs, { detached: true, stdio: "ignore" });
    child.on("error", () => console.log(`Open: ${url}`));
    child.unref();
  } catch {
    console.log(`Open: ${url}`);
  }
}

function startJob(action, payload) {
  if (job) {
    const err = new Error("An install job is already running.");
    err.status = 409;
    throw err;
  }
  if (!existsSync(INSTALL_SH)) {
    throw new Error(`install.sh not found at ${INSTALL_SH}`);
  }

  const prefix = normalizePrefix(payload.prefix);
  const skipBuild = !!payload.skipBuild;
  const dryRun = !!payload.dryRun;

  const cmdArgs = ["--prefix", prefix];
  if (action === "uninstall") {
    cmdArgs.push("--uninstall");
  } else {
    if (skipBuild) cmdArgs.push("--no-build");
    if (dryRun) cmdArgs.push("--dry-run");
  }

  const child = spawn("bash", [INSTALL_SH, ...cmdArgs], {
    cwd: ROOT,
    env: { ...process.env },
    stdio: ["ignore", "pipe", "pipe"],
  });

  lastPrefix = prefix;
  const current = {
    id: randomBytes(8).toString("hex"),
    action,
    prefix,
    child,
    startedAt: new Date().toISOString(),
    cancelled: false,
    timeout: null,
    killTimer: null,
  };
  job = current;
  lastDone = null;

  const pushLine = (line) => {
    const clean = stripAnsi(line).replace(/\r$/, "");
    if (clean === "") return;
    broadcast("log", { line: clean });
  };

  const attach = (stream) => {
    let buffer = "";
    stream.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      const lines = buffer.split(/\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) pushLine(line);
    });
    stream.on("end", () => {
      if (buffer) pushLine(buffer);
    });
  };

  attach(child.stdout);
  attach(child.stderr);

  current.timeout = setTimeout(() => {
    if (job !== current) return;
    current.cancelled = true;
    pushLine("Installer timed out after 20 minutes. Stopping…");
    terminateJob(current);
  }, MAX_RUNTIME_MS);

  child.on("error", async (error) => {
    if (job !== current) return;
    clearTimeout(current.timeout);
    job = null;
    lastDone = { ok: false, code: null, cancelled: current.cancelled, summary: error.message, action, prefix, finishedAt: new Date().toISOString() };
    broadcast("done", lastDone);
    await broadcastState();
  });

  child.on("close", async (code, signal) => {
    if (job !== current) return;
    clearTimeout(current.timeout);
    clearTimeout(current.killTimer);
    job = null;
    const ok = code === 0 && !current.cancelled;
    const summary = current.cancelled
      ? "Cancelled."
      : ok
        ? (action === "uninstall" ? "Uninstall completed." : (dryRun ? "Dry run completed." : "Installation completed."))
        : `Exited with code ${code ?? "unknown"}${signal ? ` (${signal})` : ""}.`;
    lastDone = { ok, code, cancelled: current.cancelled, summary, action, prefix, finishedAt: new Date().toISOString() };
    broadcast("done", lastDone);
    await broadcastState();
  });

  broadcast("state", { busy: true, action, prefix });
  void broadcastState();
  return { jobId: current.id };
}

function terminateJob(current = job) {
  if (!current || !current.child || current.child.killed) return;
  try {
    current.child.kill("SIGTERM");
  } catch {}
  current.killTimer = setTimeout(() => {
    try { current.child.kill("SIGKILL"); } catch {}
  }, 3000);
}

async function handleApi(req, res, url) {
  if (!requireApiAuth(req, res)) return;

  if (req.method === "GET" && url.pathname === "/api/state") {
    sendJson(res, 200, await getState());
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/events") {
    res.writeHead(200, sseHeaders());
    res.write(": connected\n\n");
    clients.add(res);
    sseSend(res, "state", await getState());
    const keepAlive = setInterval(() => {
      try { res.write(": ping\n\n"); } catch {}
    }, 15000);
    req.on("close", () => {
      clearInterval(keepAlive);
      clients.delete(res);
    });
    return;
  }

  if (req.method === "POST" && (url.pathname === "/api/install" || url.pathname === "/api/uninstall")) {
    let payload = {};
    const raw = await readBody(req);
    if (raw.trim()) {
      try { payload = JSON.parse(raw); } catch { sendJson(res, 400, { error: "Invalid JSON body." }); return; }
    }
    try {
      const action = url.pathname === "/api/uninstall" ? "uninstall" : "install";
      const result = startJob(action, payload || {});
      sendJson(res, 202, { ok: true, ...result });
    } catch (error) {
      sendJson(res, error.status || 400, { error: error.message || "Could not start installer." });
    }
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/cancel") {
    if (!job) {
      sendJson(res, 200, { ok: true, cancelled: false });
      return;
    }
    job.cancelled = true;
    broadcast("log", { line: "Cancel requested by user." });
    terminateJob(job);
    sendJson(res, 202, { ok: true, cancelled: true });
    return;
  }

  notFound(res);
}

const STATIC_FILES = new Set(["/index.html", "/styles.css", "/app.js"]);

function safeStaticPath(urlPath) {
  const raw = urlPath === "/" ? "/index.html" : urlPath;
  const decoded = decodeURIComponent(raw);
  if (!STATIC_FILES.has(decoded)) return null;
  const resolved = path.resolve(__dirname, "." + decoded);
  const root = path.resolve(__dirname) + path.sep;
  if (!resolved.startsWith(root)) return null;
  return resolved;
}

async function serveStatic(req, res, url) {
  if (!requireAuth(req, res)) return;
  if (req.method !== "GET" && req.method !== "HEAD") {
    send(res, 405, "Method not allowed");
    return;
  }

  const file = safeStaticPath(url.pathname);
  if (!file) {
    notFound(res);
    return;
  }

  let stat;
  try {
    stat = await fs.stat(file);
  } catch {
    notFound(res);
    return;
  }
  if (!stat.isFile()) {
    notFound(res);
    return;
  }

  const ext = path.extname(file).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": stat.size,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${HOST}`);

    if (url.pathname === "/") {
      if (!hostAllowed(req)) { send(res, 403, "Forbidden host."); return; }
      const token = url.searchParams.get("token");
      if (token && token === TOKEN) {
        res.writeHead(302, {
          "Set-Cookie": `${COOKIE_NAME}=${encodeURIComponent(TOKEN)}; HttpOnly; SameSite=Strict; Path=/`,
          "Location": "/",
          "Cache-Control": "no-store",
        });
        res.end();
        return;
      }
      if (!isAuthed(req)) {
        send(res, 403, "Missing installer token. Start the installer from its launcher.");
        return;
      }
      await serveStatic(req, res, new URL("/index.html", `http://${HOST}`));
      return;
    }

    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }

    await serveStatic(req, res, url);
  } catch (error) {
    if (!res.headersSent) {
      sendJson(res, 500, { error: error.message || "Internal server error." });
    }
  }
});

server.listen(Number.isFinite(PORT_ARG) && PORT_ARG > 0 ? PORT_ARG : 0, HOST, async () => {
  const port = server.address().port;
  const url = `http://${HOST}:${port}/?token=${TOKEN}`;
  console.log("opencode-subagents GUI installer");
  console.log(`Root: ${ROOT}`);
  console.log(`URL:  ${url}`);
  console.log("");
  console.log("Leave this window open while installing.");
  openBrowser(url);
});
