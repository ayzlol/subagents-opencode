"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// .gui-build/src/gui.js
var gui_exports = {};
__export(gui_exports, {
  default: () => gui_default
});
module.exports = __toCommonJS(gui_exports);
var import_web = require("solid-js/web");
var import_web2 = require("solid-js/web");
var import_web3 = require("solid-js/web");
var import_web4 = require("solid-js/web");
var import_web5 = require("solid-js/web");
var import_web6 = require("solid-js/web");
var import_web7 = require("solid-js/web");
var import_web8 = require("solid-js/web");
var import_solid_js = require("solid-js");

// .gui-build/src/gui-contract.js
var SUBAGENTS_RPC = {
  id: "subagents",
  methods: {
    configGet: {},
    configReload: {},
    agentSave: {},
    agentDelete: {},
    agentToggle: {},
    routingSet: {},
    routeSuggest: {},
    runStart: {},
    runList: {},
    runCancel: {},
    runClear: {}
  },
  events: {
    runsChanged: {},
    configChanged: {},
    notice: {}
  }
};

// .gui-build/src/config/types.js
function modelLabel(model) {
  if (!model) return "session default";
  const base = `${model.providerID}/${model.modelID}`;
  return model.variant ? `${base}#${model.variant}` : base;
}
function slugify(value) {
  const slug = value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  return slug.length > 0 ? slug : "agent";
}

// .gui-build/src/config/defaults.js
var ROLE_PRESETS = {
  research: {
    description: "Finds, compares, and summarizes information",
    instructions: "You are a research subagent. Gather evidence before answering, prefer primary sources, and finish with a short summary that lists the sources you used.",
    keywords: ["research", "investigate", "find", "compare", "docs", "sources"]
  },
  debug: {
    description: "Diagnoses failures and proposes minimal fixes",
    instructions: "You are a debugging subagent. Reproduce the problem, isolate the root cause, and report the smallest viable fix with the evidence that supports it. Do not refactor unrelated code.",
    keywords: ["debug", "bug", "error", "failure", "crash", "stack", "regression"]
  },
  "code-review": {
    description: "Reviews changes for correctness and risk",
    instructions: "You are a code review subagent. Focus on correctness, edge cases, security, and missing tests. Report findings ordered by severity with file and line references.",
    keywords: ["review", "audit", "correctness", "security", "diff", "pull request"]
  },
  testing: {
    description: "Writes and runs focused tests",
    instructions: "You are a testing subagent. Cover behavior and edge cases, keep tests deterministic, and report exact commands with their results. Never weaken an existing assertion to make a test pass.",
    keywords: ["test", "spec", "coverage", "fixture", "assert", "verify"]
  },
  custom: {
    description: "Custom subagent",
    instructions: "",
    keywords: []
  }
};

// .gui-build/src/gui/helpers.js
var TEAM_MODES = [{
  value: "off",
  label: "Off",
  detail: "No team policy; agents run only when you ask."
}, {
  value: "manager",
  label: "Manager",
  detail: "AI plans, delegates and reviews the team."
}, {
  value: "cowork",
  label: "Cowork",
  detail: "AI works alongside the agents on the same project."
}, {
  value: "split",
  label: "Split",
  detail: "Every agent gets its own independent subtask."
}];
function teamModeValue(value) {
  return TEAM_MODES.some((mode) => mode.value === value) ? String(value) : "manager";
}
function teamModeLabel(value) {
  const current = teamModeValue(value);
  return TEAM_MODES.find((mode) => mode.value === current)?.label ?? "Manager";
}
var ROLES = ["research", "debug", "code-review", "testing", "custom"];
var rowStyle = {
  display: "flex",
  "align-items": "flex-start",
  gap: "12px",
  padding: "12px",
  "border-radius": "12px",
  border: "1px solid rgba(128, 128, 128, 0.22)",
  "background-color": "rgba(127, 127, 127, 0.05)",
  "margin-bottom": "8px"
};
var sectionStyle = {
  padding: "16px 14px",
  "border-radius": "14px",
  border: "1px solid rgba(128, 128, 128, 0.20)",
  "background-color": "rgba(127, 127, 127, 0.04)",
  "margin-bottom": "12px"
};
var headingStyle = {
  "font-weight": 650,
  "font-size": "15px",
  "margin-bottom": "4px"
};
var badgeStyle = {
  display: "inline-flex",
  "align-items": "center",
  padding: "1px 8px",
  "border-radius": "999px",
  "font-size": "11px",
  border: "1px solid rgba(128,128,128,0.30)",
  "white-space": "nowrap"
};
function sameJson(a, b) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}
function mergeConfigRefs(previous, next) {
  if (!previous) return next;
  if (sameJson(previous.routing, next.routing) && Array.isArray(next.agents)) {
    const mergedAgents = next.agents.map((agent) => {
      const old = (previous.agents ?? []).find((entry) => entry?.id === agent?.id);
      return old && sameJson(old, agent) ? old : agent;
    });
    const allSame = mergedAgents.length === (previous.agents ?? []).length && mergedAgents.every((entry, index) => entry === previous.agents[index]);
    if (allSame && previous.version === next.version) return previous;
    return {
      ...next,
      agents: mergedAgents
    };
  }
  return next;
}
function mergeRunRefs(previous, next) {
  const merged = next.map((run) => {
    const old = previous.find((entry) => entry?.runID === run?.runID);
    return old && sameJson(old, run) ? old : run;
  });
  const allSame = merged.length === previous.length && merged.every((entry, index) => entry === previous[index]);
  return allSame ? previous : merged;
}
function fmtDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1e3));
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`;
}
function runTiming(run) {
  const now = Date.now();
  if (run.state === "queued") return `${fmtDuration(now - (run.queuedAt ?? now))} in queue`;
  if (run.state === "running") return `${run.phase ? `${run.phase} \xB7 ` : ""}${fmtDuration(now - (run.startedAt ?? run.queuedAt ?? now))}`;
  if (run.endedAt && run.startedAt) return `took ${fmtDuration(run.endedAt - run.startedAt)}`;
  if (run.endedAt && run.queuedAt) return `finished after ${fmtDuration(run.endedAt - run.queuedAt)}`;
  return "";
}
function failureLabel(kind) {
  if (kind === "rate_limit") return "Rate limit / quota";
  if (kind === "model_unavailable") return "Model unavailable";
  if (kind === "model_not_found") return "Model not found";
  return "";
}
var labelStyle = {
  "font-size": "12px",
  opacity: 0.72
};
function sessionReuseValue(routing) {
  if (routing?.sessionReuse === "off" || routing?.sessionReuse === "per-agent") return routing.sessionReuse;
  return routing?.keepSessions === false ? "off" : "per-agent";
}
function stateLabel(state) {
  if (state === "running") return "Running";
  if (state === "queued") return "Queued";
  if (state === "completed" || state === "done") return "Completed";
  if (state === "failed" || state === "error") return "Failed";
  if (state === "cancelled") return "Cancelled";
  return state || "Unknown";
}
function stateColors(state) {
  if (state === "running") return {
    border: "rgba(66,133,244,0.55)",
    background: "rgba(66,133,244,0.14)",
    color: "inherit"
  };
  if (state === "queued") return {
    border: "rgba(234,179,8,0.55)",
    background: "rgba(234,179,8,0.14)",
    color: "inherit"
  };
  if (state === "completed" || state === "done") return {
    border: "rgba(34,197,94,0.55)",
    background: "rgba(34,197,94,0.14)",
    color: "inherit"
  };
  if (state === "failed" || state === "error") return {
    border: "rgba(214,69,69,0.55)",
    background: "rgba(214,69,69,0.14)",
    color: "inherit"
  };
  return {
    border: "rgba(128,128,128,0.30)",
    background: "transparent",
    color: "inherit"
  };
}

// .gui-build/src/gui.js
var _tmpl$ = /* @__PURE__ */ (0, import_web.template)(`<div style="color:var(--danger, #d64545);font-size:13px;padding:8px 0">`);
var _tmpl$2 = /* @__PURE__ */ (0, import_web.template)(`<div style="font-family:ui-monospace, monospace;padding:2px 0 8px 0">Config: `);
var _tmpl$3 = /* @__PURE__ */ (0, import_web.template)(`<div style=margin-top:10px>`);
var _tmpl$4 = /* @__PURE__ */ (0, import_web.template)(`<div style=display:flex;flex-direction:column;gap:4px><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:4px 0 12px 0"><span> total</span><span> enabled</span><span> running</span><span> queued</span></div><div><div>Agents</div><div>Off agents cannot run. Edit changes model, role, rules, and capabilities. Delete removes the agent for good.</div></div><div><div>Routing</div><div>How subagents are picked, how the assistant works with them, and how their sessions are reused.</div><div style=margin-top:4px>Manager plans and verifies; Cowork works alongside the team; Split gives each agent its own subtask.</div><div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:12px;margin-top:10px;align-items:end"></div><div style=margin-top:6px>Extra runs wait in queue until a slot frees. Runs start from chat with your team style.</div></div><div><div style=display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap><div>Recent runs</div><span> running</span><span> queued</span></div><div>Live session status. Running tasks can be cancelled.`);
var _tmpl$5 = /* @__PURE__ */ (0, import_web.template)(`<div style="opacity:0.65;padding:12px 0">No subagents yet. Add one to get started.`);
var _tmpl$6 = /* @__PURE__ */ (0, import_web.template)(`<div style=opacity:0.68;font-size:12px;margin-top:3px>`);
var _tmpl$7 = /* @__PURE__ */ (0, import_web.template)(`<div style=opacity:0.72;font-size:12px;margin-top:3px>Blocked:`);
var _tmpl$8 = /* @__PURE__ */ (0, import_web.template)(`<div><div style=padding-top:2px></div><div style=flex:1;min-width:0><div style=display:flex;gap:8px;align-items:center;flex-wrap:wrap><span style=font-weight:650;font-size:15px></span><span></span><span></span></div><div style=font-size:12px;margin-top:4px><span style=opacity:0.62>Model: </span><strong></strong><span style="opacity:0.5;margin-left:8px;font-family:ui-monospace, monospace">subagent_</span></div></div><div style=padding-top:2px;display:flex;flex-direction:column;gap:6px>`);
var _tmpl$9 = /* @__PURE__ */ (0, import_web.template)(`<div style="margin-top:6px;padding:6px 8px;border-radius:8px;border:1px solid rgba(214,69,69,0.35);background-color:rgba(214,69,69,0.08);font-size:12px"><div style="color:var(--danger, #d64545)">Model issue (<!>): </div><div style=display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap>`);
var _tmpl$0 = /* @__PURE__ */ (0, import_web.template)(`<span style=opacity:0.7>No free alternative found in model list. Open Edit to change model.`);
var _tmpl$1 = /* @__PURE__ */ (0, import_web.template)(`<span style=opacity:0.8>Switch to <!>/<!>?`);
var _tmpl$10 = /* @__PURE__ */ (0, import_web.template)(`<div style="opacity:0.65;padding:12px 0">No runs yet.`);
var _tmpl$11 = /* @__PURE__ */ (0, import_web.template)(`<span style=opacity:0.7;font-size:11px>Queue #`);
var _tmpl$12 = /* @__PURE__ */ (0, import_web.template)(`<span style="color:var(--danger, #d64545);margin-left:6px">configured `);
var _tmpl$13 = /* @__PURE__ */ (0, import_web.template)(`<div style="opacity:0.55;font-size:11px;margin-top:3px;font-family:ui-monospace, monospace">`);
var _tmpl$14 = /* @__PURE__ */ (0, import_web.template)(`<div style=padding-top:2px>`);
var _tmpl$15 = /* @__PURE__ */ (0, import_web.template)(`<div><div style=flex:1;min-width:0><div style=display:flex;gap:8px;align-items:center;flex-wrap:wrap><strong style=font-size:13px></strong><span></span><span style=opacity:0.7;font-size:11px></span></div><div style=opacity:0.82;font-size:12px;margin-top:4px><span style=opacity:0.62>Model: </span></div><div style=opacity:0.78;font-size:12px;margin-top:4px></div><div style=opacity:0.7;font-size:12px;margin-top:3px;white-space:pre-wrap>`);
var _tmpl$16 = /* @__PURE__ */ (0, import_web.template)(`<div style=margin-top:10px><div style=font-size:13px;font-weight:600></div><div></div><div style="margin-top:6px;max-height:180px;overflow:auto;border:1px solid rgba(128,128,128,0.20);border-radius:8px;padding:8px 10px">`);
var _tmpl$17 = /* @__PURE__ */ (0, import_web.template)(`<div style="color:var(--danger, #d64545);font-size:13px">`);
var _tmpl$18 = /* @__PURE__ */ (0, import_web.template)(`<div>`);
var _tmpl$19 = /* @__PURE__ */ (0, import_web.template)(`<div style="font-size:12px;color:var(--danger, #d64545)">`);
var _tmpl$20 = /* @__PURE__ */ (0, import_web.template)(`<div style=margin-top:4px>`);
var _tmpl$21 = /* @__PURE__ */ (0, import_web.template)(`<div style="font-size:12px;color:var(--danger, #d64545);margin-top:6px">Catalog: `);
var _tmpl$22 = /* @__PURE__ */ (0, import_web.template)(`<div style=display:flex;flex-direction:column;gap:14px><div><div>Identity</div><div style=display:flex;flex-direction:column;gap:10px;margin-top:8px></div></div><div><div>Role &amp; rules</div><div style=display:flex;gap:10px;align-items:end;flex-wrap:wrap;margin-top:8px><div style="flex:1 1 200px"></div></div><label style=display:flex;flex-direction:column;gap:4px;font-size:13px;margin-top:10px><span style=opacity:0.75>Rules / instructions for this subagent (system prompt)</span><textarea rows=5 style="width:100%;resize:vertical;padding:8px;border-radius:6px;border:1px solid rgba(128, 128, 128, 0.3);background-color:rgba(127,127,127,0.05);color:inherit;font:inherit"></textarea></label><div style=margin-top:10px></div></div><div><div>Model &amp; variant</div><div style=font-size:12px;opacity:0.7>Pick a model from your configured providers. If the model supports variants (low / medium / high \u2026), pick one below \u2014 it is saved with the model and used for every run.</div><div style=display:flex;flex-direction:column;gap:6px;margin-top:8px><input placeholder="Filter models (gemini, deepseek, nemotron, ...)"><select size=8 style="width:100%;padding:4px;border-radius:6px;border:1px solid rgba(128,128,128,0.35);background-color:rgba(127,127,127,0.08);color:inherit;font:inherit;min-height:180px"><option value>Session default (inherit)</option></select><div style=font-size:12px;opacity:0.75>Selected model: <strong></strong> \xB7 </div><div style=font-size:12px;opacity:0.75>Will run: <strong></strong></div></div><details style=margin-top:8px><summary style=cursor:pointer;font-size:13px;opacity:0.75>Manual model entry (fallback)</summary><div style=margin-top:8px>Use this only if your model does not appear in the list. The selected model above updates from these fields.</div><div style=display:flex;gap:10px;flex-wrap:wrap;margin-top:8px><div style=flex:1;min-width:160px></div><div style=flex:1;min-width:160px></div><div style=width:150px></div></div></details></div><div><div>Capabilities</div><div>Checked items are available to this subagent. Uncheck to block it for this agent only \u2014 other agents and the main session are unaffected.</div><input placeholder="Filter skills, MCP servers, plugins\u2026"style=margin-top:8px>`);
var _tmpl$23 = /* @__PURE__ */ (0, import_web.template)(`<div style=display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap><div></div><div style=display:flex;gap:8px>`);
var _tmpl$24 = /* @__PURE__ */ (0, import_web.template)(`<option>`);
var _tmpl$25 = /* @__PURE__ */ (0, import_web.template)(`<div style=margin-top:4px>This model has no variants. Variant appears automatically for models that support it.`);
var _tmpl$26 = /* @__PURE__ */ (0, import_web.template)(`<div>No skills found.`);
var _tmpl$27 = /* @__PURE__ */ (0, import_web.template)(`<div style=opacity:0.65;font-size:12px>`);
var _tmpl$28 = /* @__PURE__ */ (0, import_web.template)(`<label style="display:flex;gap:8px;align-items:flex-start;padding:4px 0;cursor:pointer"><input type=checkbox style=margin-top:2px><span><strong style=font-size:13px></strong><span style="opacity:0.55;font-size:11px;margin-left:6px;font-family:ui-monospace, monospace">`);
var _tmpl$29 = /* @__PURE__ */ (0, import_web.template)(`<div>No MCP servers found.`);
var _tmpl$30 = /* @__PURE__ */ (0, import_web.template)(`<label style="display:flex;gap:8px;align-items:center;padding:4px 0;cursor:pointer"><input type=checkbox><span style=font-size:13px><strong></strong><span style="opacity:0.55;font-size:11px;margin-left:6px;font-family:ui-monospace, monospace"></span><span style=opacity:0.6;font-size:11px;margin-left:6px>`);
var _tmpl$31 = /* @__PURE__ */ (0, import_web.template)(`<div>No installed plugins found.`);
var _tmpl$32 = /* @__PURE__ */ (0, import_web.template)(`<label style="display:flex;gap:8px;align-items:center;padding:4px 0;cursor:pointer"><input type=checkbox><span style="font-size:13px;font-family:ui-monospace, monospace"></span><span style=opacity:0.6;font-size:11px>`);
var registry = (id) => ({
  kind: "registry",
  id
});
var TitlebarItem = registry("titlebar-item");
var Command = registry("command");
var ComposerPill = registry("composer-pill");
function client(ctx) {
  return ctx.client.rpc(SUBAGENTS_RPC);
}
function openManager(ctx) {
  ctx.dialogs.open((dialog) => (0, import_web8.createComponent)(Manager, {
    ctx,
    dialog
  }));
}
function message(error) {
  if (error instanceof Error && error.message.trim()) return error.message;
  if (typeof error === "string" && error.trim()) return error;
  return "Something went wrong.";
}
function Manager(props) {
  const ctx = props.ctx;
  const rpc = () => client(ctx);
  const [config, setConfig] = (0, import_solid_js.createSignal)(void 0);
  const [runs, setRuns] = (0, import_solid_js.createSignal)([]);
  const [error, setError] = (0, import_solid_js.createSignal)("");
  const [configPath, setConfigPath] = (0, import_solid_js.createSignal)("");
  const [models, setModels] = (0, import_solid_js.createSignal)([]);
  let rootEl;
  const agents = (0, import_solid_js.createMemo)(() => config()?.agents ?? []);
  const enabledAgents = (0, import_solid_js.createMemo)(() => agents().filter((agent) => agent.enabled));
  const routing = (0, import_solid_js.createMemo)(() => config()?.routing ?? {
    mode: "suggest",
    maxParallel: 2,
    sessionReuse: "per-agent",
    management: "manager"
  });
  const runningCount = (0, import_solid_js.createMemo)(() => runs().filter((run) => run.state === "running").length);
  const queuedCount = (0, import_solid_js.createMemo)(() => runs().filter((run) => run.state === "queued").length);
  const captureScroll = () => {
    const saved = [];
    let node = rootEl;
    while (node) {
      if (node.scrollTop > 0 && node.scrollHeight > node.clientHeight) saved.push([node, node.scrollTop]);
      node = node.parentElement ?? void 0;
    }
    return saved;
  };
  const restoreScroll = (saved) => {
    if (saved.length === 0) return;
    const apply = () => {
      for (const [el, top] of saved) el.scrollTop = top;
    };
    const raf = globalThis.requestAnimationFrame;
    if (typeof raf === "function") raf(apply);
    else setTimeout(apply, 0);
  };
  const refresh = async () => {
    const savedScroll = captureScroll();
    try {
      const [nextConfig, nextRuns] = await Promise.all([rpc().configGet({}), rpc().runList({})]);
      if (nextConfig?.config) {
        setConfig((previous) => mergeConfigRefs(previous, nextConfig.config));
      }
      if (typeof nextConfig?.path === "string" && nextConfig.path !== configPath()) {
        setConfigPath(nextConfig.path);
      }
      const nextError = nextConfig?.error ?? "";
      if (nextError !== error()) setError(nextError);
      if (nextRuns?.runs) {
        setRuns((previous) => mergeRunRefs(previous, nextRuns.runs));
      }
    } catch (cause) {
      setError(message(cause));
    }
    restoreScroll(savedScroll);
  };
  const loadModels = async () => {
    try {
      const result = await ctx.client.model?.list?.({});
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : [];
      setModels(list.map((m) => ({
        providerID: String(m.providerID ?? m.provider ?? ""),
        modelID: String(m.id ?? m.modelID ?? ""),
        name: String(m.name ?? m.id ?? m.modelID ?? ""),
        variants: Array.isArray(m.variants) ? m.variants.map((v) => String(typeof v === "string" ? v : v?.id ?? "")).filter(Boolean) : []
      })).filter((m) => m.providerID && m.modelID));
    } catch {
    }
  };
  const modelKey = (m) => `${m?.providerID ?? ""}/${m?.modelID ?? ""}`;
  const isFreeModel = (m) => {
    const id = `${m?.providerID ?? ""}/${m?.modelID ?? ""} ${m?.name ?? ""}`.toLowerCase();
    return id.includes("free") || id.includes(":free") || id.endsWith("-free");
  };
  const suggestFreeModel = (current) => {
    const cur = modelKey(current);
    const all = models();
    const free = all.filter((m) => isFreeModel(m) && modelKey(m) !== cur);
    return free[0] ?? null;
  };
  const lastModelFailure = (agentID) => {
    const list = runs().filter((r) => r.agentID === agentID && r.state === "failed" && (r.failureKind === "rate_limit" || r.failureKind === "model_unavailable" || r.failureKind === "model_not_found"));
    return list[list.length - 1] ?? null;
  };
  const switchAgentModel = async (agent, model) => {
    try {
      const next = {
        ...agent,
        model: {
          providerID: model.providerID,
          modelID: model.modelID
        },
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      const result = await rpc().agentSave({
        agent: next
      });
      if (!result?.ok) return toast("Could not switch model", result?.error, "error");
      toast("Model switched", `${agent.name} -> ${model.providerID}/${model.modelID}`, "success");
      await refresh();
    } catch (cause) {
      toast("Could not switch model", message(cause), "error");
    }
  };
  (0, import_solid_js.onMount)(() => {
    void refresh();
    void loadModels();
    const offConfig = rpc().events.on("configChanged", () => void refresh());
    const offRuns = rpc().events.on("runsChanged", () => void refresh());
    const timer = setInterval(() => void refresh(), 4e3);
    (0, import_solid_js.onCleanup)(() => {
      offConfig();
      offRuns();
      clearInterval(timer);
    });
  });
  const toast = (title, description, variant = "default") => {
    try {
      ctx.toast.show({
        title,
        description,
        variant
      });
    } catch {
    }
  };
  const toggle = async (agent, enabled) => {
    try {
      const result = await rpc().agentToggle({
        id: agent.id,
        enabled
      });
      if (!result?.ok) return toast("Could not update subagent", result?.error, "error");
      toast(enabled ? "Subagent enabled" : "Subagent disabled", agent.name, "success");
      await refresh();
    } catch (cause) {
      toast("Could not update subagent", message(cause), "error");
    }
  };
  const deleteAgent = async (agent) => {
    const confirmed = await ctx.dialogs.confirm({
      title: "Delete subagent",
      description: `Delete "${agent.name}"? This cannot be undone.`,
      confirm: "Delete",
      danger: true
    });
    if (!confirmed) return false;
    try {
      const result = await rpc().agentDelete({
        id: agent.id
      });
      if (!result?.ok) {
        toast("Could not delete subagent", result?.error, "error");
        return false;
      }
      toast("Subagent deleted", agent.name, "success");
      await refresh();
      return true;
    } catch (cause) {
      toast("Could not delete subagent", message(cause), "error");
      return false;
    }
  };
  const openForm = (agent) => {
    ctx.dialogs.open((dialog) => (0, import_web8.createComponent)(AgentForm, {
      ctx,
      dialog,
      agent,
      onSaved: () => void refresh(),
      onDelete: agent ? async () => {
        if (await deleteAgent(agent)) dialog.close();
      } : void 0
    }));
  };
  const setMode = async (mode) => {
    try {
      const result = await rpc().routingSet({
        mode
      });
      if (!result?.ok) return toast("Could not update routing", result?.error, "error");
      await refresh();
    } catch (cause) {
      toast("Could not update routing", message(cause), "error");
    }
  };
  const setMaxParallelNow = async (value) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return;
    const next = Math.max(1, Math.min(16, parsed));
    try {
      const result = await rpc().routingSet({
        maxParallel: next
      });
      if (!result?.ok) return toast("Could not update routing", result?.error, "error");
      await refresh();
    } catch (cause) {
      toast("Could not update routing", message(cause), "error");
    }
  };
  const setSessionReuse = async (sessionReuse) => {
    try {
      const result = await rpc().routingSet({
        sessionReuse
      });
      if (!result?.ok) return toast("Could not update routing", result?.error, "error");
      await refresh();
    } catch (cause) {
      toast("Could not update routing", message(cause), "error");
    }
  };
  const setManagement = async (management) => {
    try {
      const result = await rpc().routingSet({
        management
      });
      if (!result?.ok) return toast("Could not update team style", result?.error, "error");
      await refresh();
    } catch (cause) {
      toast("Could not update team style", message(cause), "error");
    }
  };
  const cancel = async (run) => {
    try {
      const result = await rpc().runCancel({
        runID: run.runID
      });
      if (!result?.ok) return toast("Could not cancel run", result?.error, "error");
      await refresh();
    } catch (cause) {
      toast("Could not cancel run", message(cause), "error");
    }
  };
  const clearRuns = async () => {
    const hasFinished = runs().some((run) => !["queued", "running"].includes(run.state));
    if (!hasFinished) {
      toast("No finished runs", "There are no finished runs to clear.", "default");
      return;
    }
    const confirmed = await ctx.dialogs.confirm({
      title: "Clear finished runs",
      description: "Remove finished runs from this list? Running tasks will stay.",
      confirm: "Clear"
    });
    if (!confirmed) return;
    try {
      await rpc().runClear();
      await refresh();
    } catch (cause) {
      toast("Could not clear runs", message(cause), "error");
    }
  };
  const queuePosition = (runID) => runs().filter((run) => run.state === "queued").findIndex((run) => run.runID === runID) + 1;
  return (0, import_web8.createComponent)(ctx.ui.Dialog, {
    title: "Subagents",
    description: "Create helpers, pick where they run, and see what they are doing.",
    size: "x-large",
    get footer() {
      return (0, import_web8.createComponent)(ctx.ui.Button, {
        variant: "neutral",
        get onClick() {
          return props.dialog.close;
        },
        children: "Close"
      });
    },
    get children() {
      var _el$ = _tmpl$4(), _el$5 = _el$.firstChild, _el$6 = _el$5.firstChild, _el$7 = _el$6.firstChild, _el$8 = _el$6.nextSibling, _el$9 = _el$8.firstChild, _el$0 = _el$8.nextSibling, _el$1 = _el$0.firstChild, _el$10 = _el$0.nextSibling, _el$11 = _el$10.firstChild, _el$12 = _el$5.nextSibling, _el$13 = _el$12.firstChild, _el$14 = _el$13.nextSibling, _el$16 = _el$12.nextSibling, _el$17 = _el$16.firstChild, _el$18 = _el$17.nextSibling, _el$19 = _el$18.nextSibling, _el$20 = _el$19.nextSibling, _el$21 = _el$20.nextSibling, _el$22 = _el$16.nextSibling, _el$23 = _el$22.firstChild, _el$24 = _el$23.firstChild, _el$25 = _el$24.nextSibling, _el$26 = _el$25.firstChild, _el$27 = _el$25.nextSibling, _el$28 = _el$27.firstChild, _el$29 = _el$23.nextSibling;
      (0, import_web7.use)((el) => {
        rootEl = el;
      }, _el$);
      (0, import_web6.insert)(_el$, (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return error();
        },
        get children() {
          var _el$2 = _tmpl$();
          (0, import_web6.insert)(_el$2, error);
          return _el$2;
        }
      }), _el$5);
      (0, import_web6.insert)(_el$, (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return configPath();
        },
        get children() {
          var _el$3 = _tmpl$2(), _el$4 = _el$3.firstChild;
          (0, import_web6.insert)(_el$3, configPath, null);
          (0, import_web5.effect)((_$p) => (0, import_web4.style)(_el$3, {
            ...labelStyle
          }, _$p));
          return _el$3;
        }
      }), _el$5);
      (0, import_web6.insert)(_el$5, (0, import_web8.createComponent)(ctx.ui.Button, {
        variant: "contrast",
        icon: "plus",
        onClick: () => openForm(null),
        children: "Add subagent"
      }), _el$6);
      (0, import_web6.insert)(_el$5, (0, import_web8.createComponent)(ctx.ui.Button, {
        icon: "refresh",
        onClick: () => void refresh(),
        children: "Refresh"
      }), _el$6);
      (0, import_web6.insert)(_el$6, () => agents().length, _el$7);
      (0, import_web6.insert)(_el$8, () => enabledAgents().length, _el$9);
      (0, import_web6.insert)(_el$0, runningCount, _el$1);
      (0, import_web6.insert)(_el$10, queuedCount, _el$11);
      (0, import_web6.insert)(_el$12, (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return agents().length > 0;
        },
        get fallback() {
          return _tmpl$5();
        },
        get children() {
          var _el$15 = _tmpl$3();
          (0, import_web6.insert)(_el$15, (0, import_web8.createComponent)(import_solid_js.For, {
            get each() {
              return agents();
            },
            children: (agent) => (() => {
              var _el$32 = _tmpl$8(), _el$33 = _el$32.firstChild, _el$34 = _el$33.nextSibling, _el$35 = _el$34.firstChild, _el$36 = _el$35.firstChild, _el$37 = _el$36.nextSibling, _el$38 = _el$37.nextSibling, _el$39 = _el$35.nextSibling, _el$40 = _el$39.firstChild, _el$41 = _el$40.nextSibling, _el$42 = _el$41.nextSibling, _el$43 = _el$42.firstChild, _el$47 = _el$34.nextSibling;
              (0, import_web6.insert)(_el$33, (0, import_web8.createComponent)(ctx.ui.Switch, {
                get label() {
                  return `Enable ${agent.name}`;
                },
                hideLabel: true,
                get checked() {
                  return Boolean(agent.enabled);
                },
                onChange: (checked) => void toggle(agent, checked)
              }));
              (0, import_web6.insert)(_el$36, () => agent.name);
              (0, import_web6.insert)(_el$37, () => agent.role);
              (0, import_web6.insert)(_el$38, () => agent.enabled ? "Enabled" : "Off");
              (0, import_web6.insert)(_el$41, () => modelLabel(agent.model));
              (0, import_web6.insert)(_el$42, () => agent.id, null);
              (0, import_web6.insert)(_el$34, (0, import_web8.createComponent)(import_solid_js.Show, {
                get when() {
                  return agent.description;
                },
                get children() {
                  var _el$44 = _tmpl$6();
                  (0, import_web6.insert)(_el$44, () => agent.description);
                  return _el$44;
                }
              }), null);
              (0, import_web6.insert)(_el$34, (0, import_web8.createComponent)(import_solid_js.Show, {
                get when() {
                  return (agent.capabilities?.deniedSkills?.length ?? 0) + (agent.capabilities?.deniedMcp?.length ?? 0) + (agent.capabilities?.deniedPlugins?.length ?? 0) > 0;
                },
                get children() {
                  var _el$45 = _tmpl$7(), _el$46 = _el$45.firstChild;
                  (0, import_web6.insert)(_el$45, (() => {
                    var _c$ = (0, import_web3.memo)(() => (agent.capabilities?.deniedSkills?.length ?? 0) > 0);
                    return () => _c$() ? ` ${(agent.capabilities.deniedSkills ?? []).join(", ")} (skills)` : "";
                  })(), null);
                  (0, import_web6.insert)(_el$45, (() => {
                    var _c$2 = (0, import_web3.memo)(() => (agent.capabilities?.deniedMcp?.length ?? 0) > 0);
                    return () => _c$2() ? ` ${(agent.capabilities.deniedMcp ?? []).join(", ")} (MCP)` : "";
                  })(), null);
                  (0, import_web6.insert)(_el$45, (() => {
                    var _c$3 = (0, import_web3.memo)(() => (agent.capabilities?.deniedPlugins?.length ?? 0) > 0);
                    return () => _c$3() ? ` ${(agent.capabilities.deniedPlugins ?? []).join(", ")} (plugins)` : "";
                  })(), null);
                  return _el$45;
                }
              }), null);
              (0, import_web6.insert)(_el$34, (0, import_web8.createComponent)(import_solid_js.Show, {
                get when() {
                  return lastModelFailure(agent.id);
                },
                children: (run) => {
                  const suggested = suggestFreeModel(agent.model ?? {});
                  return (() => {
                    var _el$48 = _tmpl$9(), _el$49 = _el$48.firstChild, _el$50 = _el$49.firstChild, _el$52 = _el$50.nextSibling, _el$51 = _el$52.nextSibling, _el$53 = _el$49.nextSibling;
                    (0, import_web6.insert)(_el$49, () => failureLabel(run().failureKind) || run().failureKind, _el$52);
                    (0, import_web6.insert)(_el$49, () => (run().error || "run failed").slice(0, 140), null);
                    (0, import_web6.insert)(_el$53, (0, import_web8.createComponent)(import_solid_js.Show, {
                      when: suggested,
                      get fallback() {
                        return _tmpl$0();
                      },
                      children: (m) => [(() => {
                        var _el$55 = _tmpl$1(), _el$56 = _el$55.firstChild, _el$59 = _el$56.nextSibling, _el$57 = _el$59.nextSibling, _el$60 = _el$57.nextSibling, _el$58 = _el$60.nextSibling;
                        (0, import_web6.insert)(_el$55, () => m().providerID, _el$59);
                        (0, import_web6.insert)(_el$55, () => m().modelID, _el$60);
                        return _el$55;
                      })(), (0, import_web8.createComponent)(ctx.ui.Button, {
                        size: "small",
                        variant: "contrast",
                        onClick: () => void switchAgentModel(agent, m()),
                        children: "Switch"
                      })]
                    }), null);
                    (0, import_web6.insert)(_el$53, (0, import_web8.createComponent)(ctx.ui.Button, {
                      size: "small",
                      onClick: () => openForm(agent),
                      children: "Edit"
                    }), null);
                    return _el$48;
                  })();
                }
              }), null);
              (0, import_web6.insert)(_el$47, (0, import_web8.createComponent)(ctx.ui.Button, {
                size: "small",
                onClick: () => openForm(agent),
                children: "Edit"
              }), null);
              (0, import_web6.insert)(_el$47, (0, import_web8.createComponent)(ctx.ui.Button, {
                size: "small",
                variant: "danger",
                onClick: () => void deleteAgent(agent),
                children: "Delete"
              }), null);
              (0, import_web5.effect)((_p$) => {
                var _v$16 = {
                  ...rowStyle,
                  opacity: agent.enabled ? 1 : 0.62
                }, _v$17 = badgeStyle, _v$18 = {
                  ...badgeStyle,
                  ...agent.enabled ? stateColors("completed") : stateColors("failed")
                };
                _p$.e = (0, import_web4.style)(_el$32, _v$16, _p$.e);
                _p$.t = (0, import_web4.style)(_el$37, _v$17, _p$.t);
                _p$.a = (0, import_web4.style)(_el$38, _v$18, _p$.a);
                return _p$;
              }, {
                e: void 0,
                t: void 0,
                a: void 0
              });
              return _el$32;
            })()
          }));
          return _el$15;
        }
      }), null);
      (0, import_web6.insert)(_el$20, (0, import_web8.createComponent)(ctx.ui.Select, {
        label: "Routing mode",
        get value() {
          return routing().mode ?? "suggest";
        },
        options: [{
          value: "off",
          label: "Off (manual only)"
        }, {
          value: "suggest",
          label: "Suggest (you choose)"
        }, {
          value: "auto",
          label: "Auto (pick for me)"
        }],
        onChange: (value) => void setMode(value)
      }), null);
      (0, import_web6.insert)(_el$20, (0, import_web8.createComponent)(ctx.ui.Select, {
        label: "Team style",
        get value() {
          return teamModeValue(routing().management);
        },
        options: [{
          value: "off",
          label: "Off (no team policy)"
        }, {
          value: "manager",
          label: "Manager (AI leads)"
        }, {
          value: "cowork",
          label: "Cowork (works alongside)"
        }, {
          value: "split",
          label: "Split (separate tasks)"
        }],
        onChange: (value) => void setManagement(value)
      }), null);
      (0, import_web6.insert)(_el$20, (0, import_web8.createComponent)(ctx.ui.Select, {
        label: "Session reuse",
        get value() {
          return sessionReuseValue(routing());
        },
        options: [{
          value: "per-agent",
          label: "Reuse same session per agent"
        }, {
          value: "off",
          label: "New session each run"
        }],
        onChange: (value) => void setSessionReuse(value)
      }), null);
      (0, import_web6.insert)(_el$20, (0, import_web8.createComponent)(ctx.ui.Select, {
        label: "Max parallel runs",
        get value() {
          return String(routing().maxParallel ?? 2);
        },
        get options() {
          return Array.from({
            length: 16
          }, (_, i) => ({
            value: String(i + 1),
            label: i + 1 === 16 ? "16 (max)" : String(i + 1)
          }));
        },
        onChange: (value) => void setMaxParallelNow(value)
      }), null);
      (0, import_web6.insert)(_el$25, runningCount, _el$26);
      (0, import_web6.insert)(_el$27, queuedCount, _el$28);
      (0, import_web6.insert)(_el$23, (0, import_web8.createComponent)(ctx.ui.Button, {
        size: "small",
        onClick: () => void clearRuns(),
        children: "Clear finished runs"
      }), null);
      (0, import_web6.insert)(_el$22, (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return runs().length > 0;
        },
        get fallback() {
          return _tmpl$10();
        },
        get children() {
          var _el$30 = _tmpl$3();
          (0, import_web6.insert)(_el$30, (0, import_web8.createComponent)(import_solid_js.For, {
            get each() {
              return runs().slice(-12).reverse();
            },
            children: (run) => (() => {
              var _el$62 = _tmpl$15(), _el$63 = _el$62.firstChild, _el$64 = _el$63.firstChild, _el$65 = _el$64.firstChild, _el$66 = _el$65.nextSibling, _el$67 = _el$66.nextSibling, _el$70 = _el$64.nextSibling, _el$71 = _el$70.firstChild, _el$74 = _el$70.nextSibling, _el$75 = _el$74.nextSibling;
              (0, import_web6.insert)(_el$65, () => run.agentName);
              (0, import_web6.insert)(_el$66, () => stateLabel(String(run.state ?? "")));
              (0, import_web6.insert)(_el$67, () => runTiming(run));
              (0, import_web6.insert)(_el$64, (0, import_web8.createComponent)(import_solid_js.Show, {
                get when() {
                  return run.state === "queued";
                },
                get children() {
                  var _el$68 = _tmpl$11(), _el$69 = _el$68.firstChild;
                  (0, import_web6.insert)(_el$68, () => queuePosition(run.runID), null);
                  return _el$68;
                }
              }), null);
              (0, import_web6.insert)(_el$70, () => modelLabel(run.actualModel ?? run.model), null);
              (0, import_web6.insert)(_el$70, (0, import_web8.createComponent)(import_solid_js.Show, {
                get when() {
                  return (0, import_web3.memo)(() => !!(run.model && run.actualModel))() && !sameJson(run.model, run.actualModel);
                },
                get children() {
                  var _el$72 = _tmpl$12(), _el$73 = _el$72.firstChild;
                  (0, import_web6.insert)(_el$72, () => modelLabel(run.model), null);
                  return _el$72;
                }
              }), null);
              (0, import_web6.insert)(_el$74, () => run.task);
              (0, import_web6.insert)(_el$75, (() => {
                var _c$4 = (0, import_web3.memo)(() => !!run.error);
                return () => _c$4() ? `Problem${failureLabel(run.failureKind) ? ` (${failureLabel(run.failureKind)})` : ""}: ${run.error}` : (0, import_web3.memo)(() => run.state === "running")() ? (0, import_web3.memo)(() => !!run.summary)() ? `Working: ${run.summary}` : run.phase ?? "Working..." : (0, import_web3.memo)(() => run.state === "queued")() ? "Waiting in queue" : run.summary || "Finished";
              })());
              (0, import_web6.insert)(_el$63, (0, import_web8.createComponent)(import_solid_js.Show, {
                get when() {
                  return run.sessionID || run.groupID;
                },
                get children() {
                  var _el$76 = _tmpl$13();
                  (0, import_web6.insert)(_el$76, (() => {
                    var _c$5 = (0, import_web3.memo)(() => !!run.sessionID);
                    return () => _c$5() ? `Session ${String(run.sessionID).slice(0, 22)}\u2026` : "";
                  })(), null);
                  (0, import_web6.insert)(_el$76, (() => {
                    var _c$6 = (0, import_web3.memo)(() => !!run.groupID);
                    return () => _c$6() ? ` \xB7 Team ${run.groupID}` : "";
                  })(), null);
                  return _el$76;
                }
              }), null);
              (0, import_web6.insert)(_el$62, (0, import_web8.createComponent)(import_solid_js.Show, {
                get when() {
                  return run.state === "queued" || run.state === "running";
                },
                get children() {
                  var _el$77 = _tmpl$14();
                  (0, import_web6.insert)(_el$77, (0, import_web8.createComponent)(ctx.ui.Button, {
                    size: "small",
                    variant: "danger",
                    onClick: () => void cancel(run),
                    children: "Cancel"
                  }));
                  return _el$77;
                }
              }), null);
              (0, import_web5.effect)((_p$) => {
                var _v$19 = rowStyle, _v$20 = {
                  ...badgeStyle,
                  ...stateColors(String(run.state ?? ""))
                };
                _p$.e = (0, import_web4.style)(_el$62, _v$19, _p$.e);
                _p$.t = (0, import_web4.style)(_el$66, _v$20, _p$.t);
                return _p$;
              }, {
                e: void 0,
                t: void 0
              });
              return _el$62;
            })()
          }));
          return _el$30;
        }
      }), null);
      (0, import_web5.effect)((_p$) => {
        var _v$ = badgeStyle, _v$2 = badgeStyle, _v$3 = {
          ...badgeStyle,
          ...stateColors("running")
        }, _v$4 = {
          ...badgeStyle,
          ...stateColors("queued")
        }, _v$5 = sectionStyle, _v$6 = headingStyle, _v$7 = labelStyle, _v$8 = sectionStyle, _v$9 = headingStyle, _v$0 = labelStyle, _v$1 = {
          ...labelStyle
        }, _v$10 = {
          ...labelStyle
        }, _v$11 = sectionStyle, _v$12 = headingStyle, _v$13 = {
          ...badgeStyle,
          ...stateColors("running")
        }, _v$14 = {
          ...badgeStyle,
          ...stateColors("queued")
        }, _v$15 = labelStyle;
        _p$.e = (0, import_web4.style)(_el$6, _v$, _p$.e);
        _p$.t = (0, import_web4.style)(_el$8, _v$2, _p$.t);
        _p$.a = (0, import_web4.style)(_el$0, _v$3, _p$.a);
        _p$.o = (0, import_web4.style)(_el$10, _v$4, _p$.o);
        _p$.i = (0, import_web4.style)(_el$12, _v$5, _p$.i);
        _p$.n = (0, import_web4.style)(_el$13, _v$6, _p$.n);
        _p$.s = (0, import_web4.style)(_el$14, _v$7, _p$.s);
        _p$.h = (0, import_web4.style)(_el$16, _v$8, _p$.h);
        _p$.r = (0, import_web4.style)(_el$17, _v$9, _p$.r);
        _p$.d = (0, import_web4.style)(_el$18, _v$0, _p$.d);
        _p$.l = (0, import_web4.style)(_el$19, _v$1, _p$.l);
        _p$.u = (0, import_web4.style)(_el$21, _v$10, _p$.u);
        _p$.c = (0, import_web4.style)(_el$22, _v$11, _p$.c);
        _p$.w = (0, import_web4.style)(_el$24, _v$12, _p$.w);
        _p$.m = (0, import_web4.style)(_el$25, _v$13, _p$.m);
        _p$.f = (0, import_web4.style)(_el$27, _v$14, _p$.f);
        _p$.y = (0, import_web4.style)(_el$29, _v$15, _p$.y);
        return _p$;
      }, {
        e: void 0,
        t: void 0,
        a: void 0,
        o: void 0,
        i: void 0,
        n: void 0,
        s: void 0,
        h: void 0,
        r: void 0,
        d: void 0,
        l: void 0,
        u: void 0,
        c: void 0,
        w: void 0,
        m: void 0,
        f: void 0,
        y: void 0
      });
      return _el$;
    }
  });
}
function AgentForm(props) {
  const ctx = props.ctx;
  const rpc = () => client(ctx);
  const existing = props.agent;
  const [name, setName] = (0, import_solid_js.createSignal)(String(existing?.name ?? ""));
  const [description, setDescription] = (0, import_solid_js.createSignal)(String(existing?.description ?? ""));
  const [role, setRole] = (0, import_solid_js.createSignal)(String(existing?.role ?? "research"));
  const [providerID, setProviderID] = (0, import_solid_js.createSignal)(String(existing?.model?.providerID ?? ""));
  const [modelID, setModelID] = (0, import_solid_js.createSignal)(String(existing?.model?.modelID ?? ""));
  const [variant, setVariant] = (0, import_solid_js.createSignal)(String(existing?.model?.variant ?? ""));
  const [instructions, setInstructions] = (0, import_solid_js.createSignal)(String(existing?.instructions ?? ""));
  const [keywords, setKeywords] = (0, import_solid_js.createSignal)((Array.isArray(existing?.keywords) ? existing.keywords : []).join(", "));
  const [saving, setSaving] = (0, import_solid_js.createSignal)(false);
  const [error, setError] = (0, import_solid_js.createSignal)("");
  const [models, setModels] = (0, import_solid_js.createSignal)([]);
  const [modelsError, setModelsError] = (0, import_solid_js.createSignal)("");
  const [modelQuery, setModelQuery] = (0, import_solid_js.createSignal)("");
  const [modelPick, setModelPick] = (0, import_solid_js.createSignal)(existing?.model?.providerID && existing?.model?.modelID ? `${existing.model.providerID}/${existing.model.modelID}` : "");
  const [deniedSkills, setDeniedSkills] = (0, import_solid_js.createSignal)([...existing?.capabilities?.deniedSkills ?? []]);
  const [deniedMcp, setDeniedMcp] = (0, import_solid_js.createSignal)([...existing?.capabilities?.deniedMcp ?? []]);
  const [deniedPlugins, setDeniedPlugins] = (0, import_solid_js.createSignal)([...existing?.capabilities?.deniedPlugins ?? []]);
  const [catalogSkills, setCatalogSkills] = (0, import_solid_js.createSignal)([]);
  const [catalogMcp, setCatalogMcp] = (0, import_solid_js.createSignal)([]);
  const [catalogPlugins, setCatalogPlugins] = (0, import_solid_js.createSignal)([]);
  const [catalogError, setCatalogError] = (0, import_solid_js.createSignal)("");
  const [capQuery, setCapQuery] = (0, import_solid_js.createSignal)("");
  const normalizeModels = (list) => list.map((m) => ({
    providerID: String(m.providerID ?? m.provider ?? ""),
    modelID: String(m.id ?? m.modelID ?? ""),
    name: String(m.name ?? m.id ?? m.modelID ?? ""),
    variants: Array.isArray(m.variants) ? m.variants.map((v) => String(typeof v === "string" ? v : v?.id ?? "")).filter(Boolean) : []
  })).filter((m) => m.providerID && m.modelID).sort((a, b) => {
    const provider = a.providerID.localeCompare(b.providerID);
    return provider !== 0 ? provider : a.name.localeCompare(b.name);
  });
  const loadModels = async () => {
    try {
      const result = await ctx.client.model?.list?.({});
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : [];
      const normalized = normalizeModels(list);
      setModels(normalized);
      const val = providerID().trim() && modelID().trim() ? `${providerID().trim()}/${modelID().trim()}` : "";
      setModelPick(val);
      if (normalized.length === 0) setModelsError("No models were returned. You can enter a model manually below.");
    } catch (e) {
      setModelsError(message(e));
    }
  };
  const loadCatalog = async () => {
    try {
      const result = await rpc().catalogGet({});
      if (Array.isArray(result?.skills)) setCatalogSkills(result.skills);
      if (Array.isArray(result?.mcp)) setCatalogMcp(result.mcp);
      if (Array.isArray(result?.plugins)) {
        setCatalogPlugins(result.plugins.filter((plugin) => !plugin.builtin));
      }
      if (Array.isArray(result?.models) && result.models.length > 0) {
        setModels(normalizeModels(result.models));
        const val = providerID().trim() && modelID().trim() ? `${providerID().trim()}/${modelID().trim()}` : "";
        setModelPick(val);
      } else {
        await loadModels();
      }
      if (result?.error) setCatalogError(String(result.error));
    } catch {
      await loadModels();
    }
  };
  (0, import_solid_js.onMount)(() => {
    void loadCatalog();
  });
  const selectedModelInfo = (0, import_solid_js.createMemo)(() => {
    const p = providerID().trim();
    const m = modelID().trim();
    if (!p || !m) return void 0;
    return models().find((entry) => entry.providerID === p && entry.modelID === m);
  });
  const variantOptions = (0, import_solid_js.createMemo)(() => {
    const info = selectedModelInfo();
    const list = [...info?.variants ?? []];
    const current = variant().trim();
    if (current && !list.includes(current)) list.unshift(current);
    return list;
  });
  const applyPreset = () => {
    const preset = ROLE_PRESETS[role()];
    if (!preset) return;
    setDescription(preset.description);
    setInstructions(preset.instructions);
    setKeywords(preset.keywords.join(", "));
  };
  const toggleDenied = (setter, current, key, allowed) => {
    const list = current();
    setter(allowed ? list.filter((entry) => entry !== key) : [.../* @__PURE__ */ new Set([...list, key])]);
  };
  const modelValue = () => {
    const p = providerID().trim();
    const m = modelID().trim();
    return p && m ? `${p}/${m}` : "";
  };
  const syncPick = (p, m) => {
    const val = p.trim() && m.trim() ? `${p.trim()}/${m.trim()}` : "";
    setModelPick(val);
  };
  const filteredModels = (0, import_solid_js.createMemo)(() => {
    const q = modelQuery().trim().toLowerCase();
    const all = models();
    const filtered = q ? all.filter((m) => `${m.providerID} ${m.modelID} ${m.name}`.toLowerCase().includes(q)) : all;
    const picked = modelPick();
    const head = picked ? filtered.filter((m) => `${m.providerID}/${m.modelID}` === picked) : [];
    const rest = picked ? filtered.filter((m) => `${m.providerID}/${m.modelID}` !== picked) : filtered;
    const out = [...head, ...rest].slice(0, 200);
    if (picked && !out.some((m) => `${m.providerID}/${m.modelID}` === picked)) {
      const matches = !q || picked.toLowerCase().includes(q);
      if (matches) {
        const idx = picked.indexOf("/");
        const p = idx > 0 ? picked.slice(0, idx) : picked;
        const m = idx > 0 ? picked.slice(idx + 1) : "";
        out.unshift({
          providerID: p,
          modelID: m,
          name: m || picked,
          manual: true
        });
      }
    }
    return out;
  });
  const pickModel = (value) => {
    setModelPick(value);
    if (!value) {
      setProviderID("");
      setModelID("");
      setVariant("");
      return;
    }
    const idx = value.indexOf("/");
    if (idx <= 0) return;
    const nextProvider = value.slice(0, idx);
    const nextModel = value.slice(idx + 1);
    setProviderID(nextProvider);
    setModelID(nextModel);
    const info = models().find((entry) => entry.providerID === nextProvider && entry.modelID === nextModel);
    const variants = info?.variants ?? [];
    const current = variant().trim();
    if (current && variants.length > 0 && !variants.includes(current)) setVariant("");
  };
  const save = async () => {
    const trimmedName = name().trim();
    if (!trimmedName) return setError("Name is required.");
    const model = providerID().trim() && modelID().trim() ? {
      providerID: providerID().trim(),
      modelID: modelID().trim(),
      ...variant().trim() ? {
        variant: variant().trim()
      } : {}
    } : null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const agent = {
      id: existing?.id ?? `${slugify(trimmedName)}-${Date.now().toString(36)}`,
      name: trimmedName,
      role: role(),
      description: description().trim(),
      enabled: existing?.enabled ?? true,
      model,
      instructions: instructions(),
      keywords: keywords().split(",").map((item) => item.trim()).filter(Boolean),
      capabilities: {
        deniedSkills: [...deniedSkills()],
        deniedMcp: [...deniedMcp()],
        deniedPlugins: [...deniedPlugins()]
      },
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    };
    setSaving(true);
    setError("");
    try {
      const result = await rpc().agentSave({
        agent
      });
      if (!result?.ok) {
        setError(result?.error ?? "Could not save subagent.");
        return;
      }
      props.dialog.close();
      props.onSaved();
      ctx.toast.show({
        title: "Subagent saved",
        variant: "success"
      });
    } catch (cause) {
      setError(message(cause));
    } finally {
      setSaving(false);
    }
  };
  const capInputStyle = {
    width: "100%",
    padding: "8px",
    "border-radius": "6px",
    border: "1px solid rgba(128,128,128,0.35)",
    "background-color": "rgba(127,127,127,0.08)",
    color: "inherit",
    font: "inherit"
  };
  const filteredSkills = (0, import_solid_js.createMemo)(() => {
    const q = capQuery().trim().toLowerCase();
    const all = catalogSkills();
    return q ? all.filter((s) => `${s.id} ${s.name} ${s.description}`.toLowerCase().includes(q)) : all;
  });
  const filteredMcp = (0, import_solid_js.createMemo)(() => {
    const q = capQuery().trim().toLowerCase();
    const all = catalogMcp();
    return q ? all.filter((s) => `${s.name} ${s.title} ${s.status}`.toLowerCase().includes(q)) : all;
  });
  const filteredPlugins = (0, import_solid_js.createMemo)(() => {
    const q = capQuery().trim().toLowerCase();
    const all = catalogPlugins();
    return q ? all.filter((s) => `${s.id} ${s.status}`.toLowerCase().includes(q)) : all;
  });
  const capabilityGroup = (title, hint, children) => (() => {
    var _el$78 = _tmpl$16(), _el$79 = _el$78.firstChild, _el$80 = _el$79.nextSibling, _el$81 = _el$80.nextSibling;
    (0, import_web6.insert)(_el$79, title);
    (0, import_web6.insert)(_el$80, hint);
    (0, import_web6.insert)(_el$81, children);
    (0, import_web5.effect)((_$p) => (0, import_web4.style)(_el$80, labelStyle, _$p));
    return _el$78;
  })();
  return (0, import_web8.createComponent)(ctx.ui.Dialog, {
    title: existing ? "Edit subagent" : "Add subagent",
    size: "large",
    get footer() {
      return (() => {
        var _el$125 = _tmpl$23(), _el$126 = _el$125.firstChild, _el$127 = _el$126.nextSibling;
        (0, import_web6.insert)(_el$126, (0, import_web8.createComponent)(import_solid_js.Show, {
          get when() {
            return Boolean(existing && props.onDelete);
          },
          get children() {
            return (0, import_web8.createComponent)(ctx.ui.Button, {
              variant: "danger",
              onClick: () => props.onDelete?.(),
              children: "Delete subagent"
            });
          }
        }));
        (0, import_web6.insert)(_el$127, (0, import_web8.createComponent)(ctx.ui.Button, {
          get onClick() {
            return props.dialog.close;
          },
          children: "Cancel"
        }), null);
        (0, import_web6.insert)(_el$127, (0, import_web8.createComponent)(ctx.ui.Button, {
          variant: "contrast",
          get busy() {
            return saving();
          },
          onClick: () => void save(),
          children: "Save"
        }), null);
        return _el$125;
      })();
    },
    get children() {
      var _el$82 = _tmpl$22(), _el$84 = _el$82.firstChild, _el$85 = _el$84.firstChild, _el$86 = _el$85.nextSibling, _el$87 = _el$84.nextSibling, _el$88 = _el$87.firstChild, _el$90 = _el$88.nextSibling, _el$91 = _el$90.firstChild, _el$92 = _el$90.nextSibling, _el$93 = _el$92.firstChild, _el$94 = _el$93.nextSibling, _el$95 = _el$92.nextSibling, _el$96 = _el$87.nextSibling, _el$97 = _el$96.firstChild, _el$98 = _el$97.nextSibling, _el$99 = _el$98.nextSibling, _el$100 = _el$99.firstChild, _el$101 = _el$100.nextSibling, _el$102 = _el$101.firstChild, _el$103 = _el$101.nextSibling, _el$104 = _el$103.firstChild, _el$105 = _el$104.nextSibling, _el$106 = _el$105.nextSibling, _el$109 = _el$103.nextSibling, _el$110 = _el$109.firstChild, _el$111 = _el$110.nextSibling, _el$112 = _el$99.nextSibling, _el$113 = _el$112.firstChild, _el$114 = _el$113.nextSibling, _el$115 = _el$114.nextSibling, _el$116 = _el$115.firstChild, _el$117 = _el$116.nextSibling, _el$118 = _el$117.nextSibling, _el$119 = _el$96.nextSibling, _el$120 = _el$119.firstChild, _el$121 = _el$120.nextSibling, _el$122 = _el$121.nextSibling;
      (0, import_web6.insert)(_el$82, (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return error();
        },
        get children() {
          var _el$83 = _tmpl$17();
          (0, import_web6.insert)(_el$83, error);
          return _el$83;
        }
      }), _el$84);
      (0, import_web6.insert)(_el$86, (0, import_web8.createComponent)(ctx.ui.TextInput, {
        label: "Name",
        get value() {
          return name();
        },
        onInput: setName,
        autofocus: true
      }), null);
      (0, import_web6.insert)(_el$86, (0, import_web8.createComponent)(ctx.ui.TextInput, {
        label: "Description",
        placeholder: "What this subagent is for (e.g. debug, design, docs)",
        get value() {
          return description();
        },
        onInput: setDescription
      }), null);
      (0, import_web6.insert)(_el$87, (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return ROLE_PRESETS[role()]?.description;
        },
        get children() {
          var _el$89 = _tmpl$18();
          (0, import_web6.insert)(_el$89, () => ROLE_PRESETS[role()]?.description);
          (0, import_web5.effect)((_$p) => (0, import_web4.style)(_el$89, labelStyle, _$p));
          return _el$89;
        }
      }), _el$90);
      (0, import_web6.insert)(_el$91, (0, import_web8.createComponent)(ctx.ui.Select, {
        label: "Role",
        get value() {
          return role();
        },
        get options() {
          return ROLES.map((value) => ({
            value,
            label: value
          }));
        },
        onChange: setRole
      }));
      (0, import_web6.insert)(_el$90, (0, import_web8.createComponent)(ctx.ui.Button, {
        size: "small",
        onClick: applyPreset,
        children: "Apply role preset"
      }), null);
      _el$94.$$input = (event) => setInstructions(event.currentTarget.value);
      (0, import_web6.insert)(_el$95, (0, import_web8.createComponent)(ctx.ui.TextInput, {
        label: "Keywords (routing hints)",
        placeholder: "comma separated, e.g. debug, error, stacktrace",
        get value() {
          return keywords();
        },
        onInput: setKeywords
      }));
      _el$100.$$input = (e) => setModelQuery(e.currentTarget.value);
      _el$101.addEventListener("change", (e) => pickModel(e.currentTarget.value));
      (0, import_web6.insert)(_el$101, (0, import_web8.createComponent)(import_solid_js.For, {
        get each() {
          return filteredModels();
        },
        children: (m) => {
          const val = `${m.providerID}/${m.modelID}`;
          const label = m.manual ? `${m.providerID} / ${m.modelID} (manual entry)` : `${m.providerID} / ${m.name}  (${m.modelID})`;
          return (() => {
            var _el$128 = _tmpl$24();
            _el$128.value = val;
            (0, import_web6.insert)(_el$128, label);
            return _el$128;
          })();
        }
      }), null);
      (0, import_web6.insert)(_el$105, () => modelValue() || "Session default (inherit)");
      (0, import_web6.insert)(_el$103, (() => {
        var _c$7 = (0, import_web3.memo)(() => !!selectedModelInfo()?.name);
        return () => _c$7() ? [" \xB7 ", (0, import_web3.memo)(() => selectedModelInfo().name)] : null;
      })(), _el$106);
      (0, import_web6.insert)(_el$103, (() => {
        var _c$8 = (0, import_web3.memo)(() => !!models().length);
        return () => _c$8() ? `${filteredModels().length}/${models().length} shown` : modelsError() ? "Model list unavailable" : "Loading models...";
      })(), null);
      (0, import_web6.insert)(_el$99, (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return modelsError();
        },
        get children() {
          var _el$107 = _tmpl$19();
          (0, import_web6.insert)(_el$107, modelsError);
          return _el$107;
        }
      }), _el$109);
      (0, import_web6.insert)(_el$99, (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return variantOptions().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$129 = _tmpl$25();
            (0, import_web5.effect)((_$p) => (0, import_web4.style)(_el$129, {
              ...labelStyle
            }, _$p));
            return _el$129;
          })();
        },
        get children() {
          var _el$108 = _tmpl$20();
          (0, import_web6.insert)(_el$108, (0, import_web8.createComponent)(ctx.ui.Select, {
            label: "Variant",
            get value() {
              return variant();
            },
            get options() {
              return [{
                value: "",
                label: "Model default"
              }, ...variantOptions().map((entry) => ({
                value: entry,
                label: entry
              }))];
            },
            onChange: (value) => setVariant(value)
          }));
          return _el$108;
        }
      }), _el$109);
      (0, import_web6.insert)(_el$111, () => modelLabel(modelValue() ? {
        providerID: providerID().trim(),
        modelID: modelID().trim(),
        ...variant().trim() ? {
          variant: variant().trim()
        } : {}
      } : null));
      (0, import_web6.insert)(_el$116, (0, import_web8.createComponent)(ctx.ui.TextInput, {
        label: "Provider ID",
        placeholder: "providerID",
        get value() {
          return providerID();
        },
        onInput: (v) => {
          setProviderID(v);
          syncPick(v, modelID());
        }
      }));
      (0, import_web6.insert)(_el$117, (0, import_web8.createComponent)(ctx.ui.TextInput, {
        label: "Model ID",
        placeholder: "modelID",
        get value() {
          return modelID();
        },
        onInput: (v) => {
          setModelID(v);
          syncPick(providerID(), v);
        }
      }));
      (0, import_web6.insert)(_el$118, (0, import_web8.createComponent)(ctx.ui.TextInput, {
        label: "Variant",
        placeholder: "optional",
        get value() {
          return variant();
        },
        onInput: setVariant
      }));
      _el$122.$$input = (e) => setCapQuery(e.currentTarget.value);
      (0, import_web6.insert)(_el$119, (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return catalogError();
        },
        get children() {
          var _el$123 = _tmpl$21(), _el$124 = _el$123.firstChild;
          (0, import_web6.insert)(_el$123, catalogError, null);
          return _el$123;
        }
      }), null);
      (0, import_web6.insert)(_el$119, () => capabilityGroup("Skills", "Installed skills this subagent may load.", (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return filteredSkills().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$130 = _tmpl$26();
            (0, import_web5.effect)((_$p) => (0, import_web4.style)(_el$130, labelStyle, _$p));
            return _el$130;
          })();
        },
        get children() {
          return (0, import_web8.createComponent)(import_solid_js.For, {
            get each() {
              return filteredSkills();
            },
            children: (skill) => (() => {
              var _el$131 = _tmpl$28(), _el$132 = _el$131.firstChild, _el$133 = _el$132.nextSibling, _el$134 = _el$133.firstChild, _el$135 = _el$134.nextSibling;
              _el$132.addEventListener("change", (e) => toggleDenied(setDeniedSkills, deniedSkills, skill.id, e.currentTarget.checked));
              (0, import_web6.insert)(_el$134, () => skill.name || skill.id);
              (0, import_web6.insert)(_el$135, () => skill.id);
              (0, import_web6.insert)(_el$133, (0, import_web8.createComponent)(import_solid_js.Show, {
                get when() {
                  return skill.description;
                },
                get children() {
                  var _el$136 = _tmpl$27();
                  (0, import_web6.insert)(_el$136, () => String(skill.description).slice(0, 140));
                  return _el$136;
                }
              }), null);
              (0, import_web5.effect)(() => _el$132.checked = !deniedSkills().includes(skill.id));
              return _el$131;
            })()
          });
        }
      })), null);
      (0, import_web6.insert)(_el$119, () => capabilityGroup("MCP servers", "Installed MCP servers this subagent may use.", (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return filteredMcp().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$137 = _tmpl$29();
            (0, import_web5.effect)((_$p) => (0, import_web4.style)(_el$137, labelStyle, _$p));
            return _el$137;
          })();
        },
        get children() {
          return (0, import_web8.createComponent)(import_solid_js.For, {
            get each() {
              return filteredMcp();
            },
            children: (server) => (() => {
              var _el$138 = _tmpl$30(), _el$139 = _el$138.firstChild, _el$140 = _el$139.nextSibling, _el$141 = _el$140.firstChild, _el$142 = _el$141.nextSibling, _el$143 = _el$142.nextSibling;
              _el$139.addEventListener("change", (e) => toggleDenied(setDeniedMcp, deniedMcp, server.name, e.currentTarget.checked));
              (0, import_web6.insert)(_el$141, () => server.title || server.name);
              (0, import_web6.insert)(_el$142, () => server.name);
              (0, import_web6.insert)(_el$143, () => server.status);
              (0, import_web5.effect)(() => _el$139.checked = !deniedMcp().includes(server.name));
              return _el$138;
            })()
          });
        }
      })), null);
      (0, import_web6.insert)(_el$119, () => capabilityGroup("Plugins", "Installed (non-built-in) plugins this subagent may use.", (0, import_web8.createComponent)(import_solid_js.Show, {
        get when() {
          return filteredPlugins().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$144 = _tmpl$31();
            (0, import_web5.effect)((_$p) => (0, import_web4.style)(_el$144, labelStyle, _$p));
            return _el$144;
          })();
        },
        get children() {
          return (0, import_web8.createComponent)(import_solid_js.For, {
            get each() {
              return filteredPlugins();
            },
            children: (plugin) => (() => {
              var _el$145 = _tmpl$32(), _el$146 = _el$145.firstChild, _el$147 = _el$146.nextSibling, _el$148 = _el$147.nextSibling;
              _el$146.addEventListener("change", (e) => toggleDenied(setDeniedPlugins, deniedPlugins, plugin.id, e.currentTarget.checked));
              (0, import_web6.insert)(_el$147, () => plugin.id);
              (0, import_web6.insert)(_el$148, () => plugin.status);
              (0, import_web5.effect)(() => _el$146.checked = !deniedPlugins().includes(plugin.id));
              return _el$145;
            })()
          });
        }
      })), null);
      (0, import_web5.effect)((_p$) => {
        var _v$21 = headingStyle, _v$22 = headingStyle, _v$23 = headingStyle, _v$24 = capInputStyle, _v$25 = {
          ...labelStyle
        }, _v$26 = headingStyle, _v$27 = labelStyle, _v$28 = {
          ...capInputStyle
        };
        _p$.e = (0, import_web4.style)(_el$85, _v$21, _p$.e);
        _p$.t = (0, import_web4.style)(_el$88, _v$22, _p$.t);
        _p$.a = (0, import_web4.style)(_el$97, _v$23, _p$.a);
        _p$.o = (0, import_web4.style)(_el$100, _v$24, _p$.o);
        _p$.i = (0, import_web4.style)(_el$114, _v$25, _p$.i);
        _p$.n = (0, import_web4.style)(_el$120, _v$26, _p$.n);
        _p$.s = (0, import_web4.style)(_el$121, _v$27, _p$.s);
        _p$.h = (0, import_web4.style)(_el$122, _v$28, _p$.h);
        return _p$;
      }, {
        e: void 0,
        t: void 0,
        a: void 0,
        o: void 0,
        i: void 0,
        n: void 0,
        s: void 0,
        h: void 0
      });
      (0, import_web5.effect)(() => _el$94.value = instructions());
      (0, import_web5.effect)(() => _el$100.value = modelQuery());
      (0, import_web5.effect)(() => _el$101.value = modelPick());
      (0, import_web5.effect)(() => _el$122.value = capQuery());
      return _el$82;
    }
  });
}
var gui_default = {
  setup(ctx) {
    const [active, setActive] = (0, import_solid_js.createSignal)(0);
    const [attention, setAttention] = (0, import_solid_js.createSignal)(0);
    const [management, setManagement] = (0, import_solid_js.createSignal)("manager");
    const loadManagement = async () => {
      try {
        const result = await client(ctx).configGet({});
        setManagement(teamModeValue(result?.config?.routing?.management));
      } catch {
      }
    };
    const setTeamMode = async (value) => {
      const previous = management();
      setManagement(value);
      try {
        const result = await client(ctx).routingSet({
          management: value
        });
        if (!result?.ok) throw new Error(result?.error ?? "Could not update team style.");
      } catch (cause) {
        setManagement(previous);
        try {
          ctx.toast.show({
            title: "Could not update team style",
            description: message(cause),
            variant: "error"
          });
        } catch {
        }
      }
    };
    const tick = async () => {
      try {
        const result = await client(ctx).runList({});
        const list = result?.runs ?? [];
        setActive(list.filter((run) => run.state === "running" || run.state === "queued").length);
        const bad = new Set(list.filter((run) => run.state === "failed" && ["rate_limit", "model_unavailable", "model_not_found"].includes(String(run.failureKind ?? ""))).map((run) => String(run.agentID ?? "")));
        setAttention(bad.size);
      } catch {
      }
    };
    void tick();
    void loadManagement();
    const timer = setInterval(() => void tick(), 5e3);
    let offConfig = () => void 0;
    try {
      offConfig = client(ctx).events.on("configChanged", () => void loadManagement());
    } catch {
    }
    const open = () => openManager(ctx);
    ctx.add(Command, () => ({
      id: "manage",
      title: "Subagents: Manage",
      description: "Configure model-assigned subagents and route work to them.",
      keywords: "agents delegation subagents",
      slash: {
        name: "subagents"
      },
      run: open
    }));
    ctx.add(TitlebarItem, () => ({
      id: "subagents",
      label: active() > 0 ? `Subagents ${active()}` : attention() > 0 ? `Subagents !` : "Subagents",
      title: attention() > 0 ? "Subagents (model issue detected)" : "Manage subagents",
      icon: "task",
      run: open
    }));
    try {
      ctx.add(ComposerPill, () => ({
        id: "team-mode",
        order: 20,
        show: () => ({
          label: `Team: ${teamModeLabel(management())}`,
          icon: "task",
          title: "Subagent team mode",
          rows: [...TEAM_MODES.map((mode) => ({
            id: mode.value,
            label: mode.label,
            detail: mode.detail,
            ...management() === mode.value ? {
              icon: "check",
              tone: "success"
            } : {},
            run: () => void setTeamMode(mode.value)
          })), {
            id: "manage",
            label: "Manage subagents\u2026",
            detail: "Open the manager",
            run: open
          }]
        })
      }));
    } catch {
    }
    return () => {
      offConfig();
      clearInterval(timer);
    };
  }
};
(0, import_web2.delegateEvents)(["input"]);
