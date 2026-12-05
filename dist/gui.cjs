var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toCommonJS = (from) => {
  var entry = (__moduleCache ??= new WeakMap).get(from), desc;
  if (entry)
    return entry;
  entry = __defProp({}, "__esModule", { value: true });
  if (from && typeof from === "object" || typeof from === "function") {
    for (var key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(entry, key))
        __defProp(entry, key, {
          get: __accessProp.bind(from, key),
          enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
        });
  }
  __moduleCache.set(from, entry);
  return entry;
};
var __moduleCache;
var __returnValue = (v) => v;
function __exportSetter(name, newValue) {
  this[name] = __returnValue.bind(null, newValue);
}
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: __exportSetter.bind(all, name)
    });
};

// src/.gui.build.js
var exports___gui_build = {};
__export(exports___gui_build, {
  default: () => __gui_build_default
});
module.exports = __toCommonJS(exports___gui_build);
var import_web = require("solid-js/web");
var import_web2 = require("solid-js/web");
var import_web3 = require("solid-js/web");
var import_web4 = require("solid-js/web");
var import_web5 = require("solid-js/web");
var import_web6 = require("solid-js/web");
var import_web7 = require("solid-js/web");
var import_web8 = require("solid-js/web");
var import_solid_js = require("solid-js");

// src/gui-contract.ts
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

// src/config/defaults.ts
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

// src/.gui.build.js
var _tmpl$ = /* @__PURE__ */ import_web.template(`<div style="color:var(--danger, #d64545);font-size:13px;padding:8px 0">`);
var _tmpl$2 = /* @__PURE__ */ import_web.template(`<div style=margin-top:10px>`);
var _tmpl$3 = /* @__PURE__ */ import_web.template(`<div style=display:flex;flex-direction:column;gap:4px><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:4px 0 12px 0"><span> total</span><span> enabled</span><span> running</span><span> queued</span></div><div><div>Agents</div><div>Off agents cannot run. Edit changes model, role, rules, and capabilities. Delete removes the agent for good.</div></div><div><div>Routing</div><div>How subagents are picked, how the assistant works with them, and how their sessions are reused.</div><div style=margin-top:4px>Manager plans and verifies; Cowork works alongside the team; Split gives each agent its own subtask.</div><div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:12px;margin-top:10px;align-items:end"></div><div style=margin-top:6px>Extra runs wait in queue until a slot frees. Runs start from chat with your team style.</div></div><div><div style=display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap><div>Recent runs</div><span> running</span><span> queued</span></div><div>Live session status. Running tasks can be cancelled.`);
var _tmpl$4 = /* @__PURE__ */ import_web.template(`<div style="opacity:0.65;padding:12px 0">No subagents yet. Add one to get started.`);
var _tmpl$5 = /* @__PURE__ */ import_web.template(`<div style=opacity:0.68;font-size:12px;margin-top:3px>`);
var _tmpl$6 = /* @__PURE__ */ import_web.template(`<div style=opacity:0.72;font-size:12px;margin-top:3px>Blocked:`);
var _tmpl$7 = /* @__PURE__ */ import_web.template(`<div><div style=padding-top:2px></div><div style=flex:1;min-width:0><div style=display:flex;gap:8px;align-items:center;flex-wrap:wrap><span style=font-weight:650;font-size:15px></span><span></span><span></span></div><div style=font-size:12px;margin-top:4px><span style=opacity:0.62>Model: </span><strong></strong><span style="opacity:0.5;margin-left:8px;font-family:ui-monospace, monospace">subagent_</span></div></div><div style=padding-top:2px;display:flex;flex-direction:column;gap:6px>`);
var _tmpl$8 = /* @__PURE__ */ import_web.template(`<div style="margin-top:6px;padding:6px 8px;border-radius:8px;border:1px solid rgba(214,69,69,0.35);background-color:rgba(214,69,69,0.08);font-size:12px"><div style="color:var(--danger, #d64545)">Model issue (<!>): </div><div style=display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap>`);
var _tmpl$9 = /* @__PURE__ */ import_web.template(`<span style=opacity:0.7>No free alternative found in model list. Open Edit to change model.`);
var _tmpl$0 = /* @__PURE__ */ import_web.template(`<span style=opacity:0.8>Switch to <!>/<!>?`);
var _tmpl$1 = /* @__PURE__ */ import_web.template(`<div style="opacity:0.65;padding:12px 0">No runs yet.`);
var _tmpl$10 = /* @__PURE__ */ import_web.template(`<span style=opacity:0.7;font-size:11px>Queue #`);
var _tmpl$11 = /* @__PURE__ */ import_web.template(`<span style="color:var(--danger, #d64545);margin-left:6px">configured `);
var _tmpl$12 = /* @__PURE__ */ import_web.template(`<div style="opacity:0.55;font-size:11px;margin-top:3px;font-family:ui-monospace, monospace">`);
var _tmpl$13 = /* @__PURE__ */ import_web.template(`<div style=padding-top:2px>`);
var _tmpl$14 = /* @__PURE__ */ import_web.template(`<div><div style=flex:1;min-width:0><div style=display:flex;gap:8px;align-items:center;flex-wrap:wrap><strong style=font-size:13px></strong><span></span><span style=opacity:0.7;font-size:11px></span></div><div style=opacity:0.82;font-size:12px;margin-top:4px><span style=opacity:0.62>Model: </span></div><div style=opacity:0.78;font-size:12px;margin-top:4px></div><div style=opacity:0.7;font-size:12px;margin-top:3px;white-space:pre-wrap>`);
var _tmpl$15 = /* @__PURE__ */ import_web.template(`<div style=margin-top:10px><div style=font-size:13px;font-weight:600></div><div></div><div style="margin-top:6px;max-height:180px;overflow:auto;border:1px solid rgba(128,128,128,0.20);border-radius:8px;padding:8px 10px">`);
var _tmpl$16 = /* @__PURE__ */ import_web.template(`<div style="color:var(--danger, #d64545);font-size:13px">`);
var _tmpl$17 = /* @__PURE__ */ import_web.template(`<div>`);
var _tmpl$18 = /* @__PURE__ */ import_web.template(`<div style="font-size:12px;color:var(--danger, #d64545)">`);
var _tmpl$19 = /* @__PURE__ */ import_web.template(`<div style=margin-top:4px>`);
var _tmpl$20 = /* @__PURE__ */ import_web.template(`<div style="font-size:12px;color:var(--danger, #d64545);margin-top:6px">Catalog: `);
var _tmpl$21 = /* @__PURE__ */ import_web.template(`<div style=display:flex;flex-direction:column;gap:14px><div><div>Identity</div><div style=display:flex;flex-direction:column;gap:10px;margin-top:8px></div></div><div><div>Role &amp; rules</div><div style=display:flex;gap:10px;align-items:end;flex-wrap:wrap;margin-top:8px><div style="flex:1 1 200px"></div></div><label style=display:flex;flex-direction:column;gap:4px;font-size:13px;margin-top:10px><span style=opacity:0.75>Rules / instructions for this subagent (system prompt)</span><textarea rows=5 style="width:100%;resize:vertical;padding:8px;border-radius:6px;border:1px solid rgba(128, 128, 128, 0.3);background-color:rgba(127,127,127,0.05);color:inherit;font:inherit"></textarea></label><div style=margin-top:10px></div></div><div><div>Model &amp; variant</div><div style=font-size:12px;opacity:0.7>Pick a model from your configured providers. If the model supports variants (low / medium / high …), pick one below — it is saved with the model and used for every run.</div><div style=display:flex;flex-direction:column;gap:6px;margin-top:8px><input placeholder="Filter models (gemini, deepseek, nemotron, ...)"><select size=8 style="width:100%;padding:4px;border-radius:6px;border:1px solid rgba(128,128,128,0.35);background-color:rgba(127,127,127,0.08);color:inherit;font:inherit;min-height:180px"><option value>Session default (inherit)</option></select><div style=font-size:12px;opacity:0.75>Selected model: <strong></strong> · </div><div style=font-size:12px;opacity:0.75>Will run: <strong></strong></div></div><details style=margin-top:8px><summary style=cursor:pointer;font-size:13px;opacity:0.75>Manual model entry (fallback)</summary><div style=margin-top:8px>Use this only if your model does not appear in the list. The selected model above updates from these fields.</div><div style=display:flex;gap:10px;flex-wrap:wrap;margin-top:8px><div style=flex:1;min-width:160px></div><div style=flex:1;min-width:160px></div><div style=width:150px></div></div></details></div><div><div>Capabilities</div><div>Checked items are available to this subagent. Uncheck to block it for this agent only — other agents and the main session are unaffected.</div><input placeholder="Filter skills, MCP servers, plugins…"style=margin-top:8px>`);
var _tmpl$22 = /* @__PURE__ */ import_web.template(`<div style=display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap><div></div><div style=display:flex;gap:8px>`);
var _tmpl$23 = /* @__PURE__ */ import_web.template(`<option>`);
var _tmpl$24 = /* @__PURE__ */ import_web.template(`<div style=margin-top:4px>This model has no variants. Variant appears automatically for models that support it.`);
var _tmpl$25 = /* @__PURE__ */ import_web.template(`<div>No skills found.`);
var _tmpl$26 = /* @__PURE__ */ import_web.template(`<div style=opacity:0.65;font-size:12px>`);
var _tmpl$27 = /* @__PURE__ */ import_web.template(`<label style="display:flex;gap:8px;align-items:flex-start;padding:4px 0;cursor:pointer"><input type=checkbox style=margin-top:2px><span><strong style=font-size:13px></strong><span style="opacity:0.55;font-size:11px;margin-left:6px;font-family:ui-monospace, monospace">`);
var _tmpl$28 = /* @__PURE__ */ import_web.template(`<div>No MCP servers found.`);
var _tmpl$29 = /* @__PURE__ */ import_web.template(`<label style="display:flex;gap:8px;align-items:center;padding:4px 0;cursor:pointer"><input type=checkbox><span style=font-size:13px><strong></strong><span style="opacity:0.55;font-size:11px;margin-left:6px;font-family:ui-monospace, monospace"></span><span style=opacity:0.6;font-size:11px;margin-left:6px>`);
var _tmpl$30 = /* @__PURE__ */ import_web.template(`<div>No installed plugins found.`);
var _tmpl$31 = /* @__PURE__ */ import_web.template(`<label style="display:flex;gap:8px;align-items:center;padding:4px 0;cursor:pointer"><input type=checkbox><span style="font-size:13px;font-family:ui-monospace, monospace"></span><span style=opacity:0.6;font-size:11px>`);
var registry = (id) => ({
  kind: "registry",
  id
});
var TitlebarItem = registry("titlebar-item");
var Command = registry("command");
var ComposerPill = registry("composer-pill");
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
  if (!previous)
    return next;
  if (sameJson(previous.routing, next.routing) && Array.isArray(next.agents)) {
    const mergedAgents = next.agents.map((agent) => {
      const old = (previous.agents ?? []).find((entry) => entry?.id === agent?.id);
      return old && sameJson(old, agent) ? old : agent;
    });
    const allSame = mergedAgents.length === (previous.agents ?? []).length && mergedAgents.every((entry, index) => entry === previous.agents[index]);
    if (allSame && previous.version === next.version)
      return previous;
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
  const total = Math.max(0, Math.round(ms / 1000));
  if (total < 60)
    return `${total}s`;
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`;
}
function runTiming(run) {
  const now = Date.now();
  if (run.state === "queued")
    return `${fmtDuration(now - (run.queuedAt ?? now))} in queue`;
  if (run.state === "running")
    return `${run.phase ? `${run.phase} · ` : ""}${fmtDuration(now - (run.startedAt ?? run.queuedAt ?? now))}`;
  if (run.endedAt && run.startedAt)
    return `took ${fmtDuration(run.endedAt - run.startedAt)}`;
  if (run.endedAt && run.queuedAt)
    return `finished after ${fmtDuration(run.endedAt - run.queuedAt)}`;
  return "";
}
function failureLabel(kind) {
  if (kind === "rate_limit")
    return "Rate limit / quota";
  if (kind === "model_unavailable")
    return "Model unavailable";
  if (kind === "model_not_found")
    return "Model not found";
  return "";
}
var labelStyle = {
  "font-size": "12px",
  opacity: 0.72
};
function modelLabel(model) {
  if (!model)
    return "Session default model";
  const base = `${model.providerID}/${model.modelID}`;
  return model.variant ? `${base} (${model.variant})` : base;
}
function slugify(value) {
  const slug = value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  return slug.length > 0 ? slug : "agent";
}
function client(ctx) {
  return ctx.client.rpc(SUBAGENTS_RPC);
}
function openManager(ctx) {
  ctx.dialogs.open((dialog) => import_web8.createComponent(Manager, {
    ctx,
    dialog
  }));
}
function message(error) {
  if (error instanceof Error && error.message.trim())
    return error.message;
  if (typeof error === "string" && error.trim())
    return error;
  return "Something went wrong.";
}
function sessionReuseValue(routing) {
  if (routing?.sessionReuse === "off" || routing?.sessionReuse === "per-agent")
    return routing.sessionReuse;
  return routing?.keepSessions === false ? "off" : "per-agent";
}
function stateLabel(state) {
  if (state === "running")
    return "Running";
  if (state === "queued")
    return "Queued";
  if (state === "completed" || state === "done")
    return "Completed";
  if (state === "failed" || state === "error")
    return "Failed";
  if (state === "cancelled")
    return "Cancelled";
  return state || "Unknown";
}
function stateColors(state) {
  if (state === "running")
    return {
      border: "rgba(66,133,244,0.55)",
      background: "rgba(66,133,244,0.14)",
      color: "inherit"
    };
  if (state === "queued")
    return {
      border: "rgba(234,179,8,0.55)",
      background: "rgba(234,179,8,0.14)",
      color: "inherit"
    };
  if (state === "completed" || state === "done")
    return {
      border: "rgba(34,197,94,0.55)",
      background: "rgba(34,197,94,0.14)",
      color: "inherit"
    };
  if (state === "failed" || state === "error")
    return {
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
function Manager(props) {
  const ctx = props.ctx;
  const rpc = () => client(ctx);
  const [config, setConfig] = import_solid_js.createSignal(undefined);
  const [runs, setRuns] = import_solid_js.createSignal([]);
  const [error, setError] = import_solid_js.createSignal("");
  const [models, setModels] = import_solid_js.createSignal([]);
  let rootEl;
  const agents = import_solid_js.createMemo(() => config()?.agents ?? []);
  const enabledAgents = import_solid_js.createMemo(() => agents().filter((agent) => agent.enabled));
  const routing = import_solid_js.createMemo(() => config()?.routing ?? {
    mode: "suggest",
    maxParallel: 2,
    sessionReuse: "per-agent",
    management: "manager"
  });
  const runningCount = import_solid_js.createMemo(() => runs().filter((run) => run.state === "running").length);
  const queuedCount = import_solid_js.createMemo(() => runs().filter((run) => run.state === "queued").length);
  const captureScroll = () => {
    const saved = [];
    let node = rootEl;
    while (node) {
      if (node.scrollTop > 0 && node.scrollHeight > node.clientHeight)
        saved.push([node, node.scrollTop]);
      node = node.parentElement ?? undefined;
    }
    return saved;
  };
  const restoreScroll = (saved) => {
    if (saved.length === 0)
      return;
    const apply = () => {
      for (const [el, top] of saved)
        el.scrollTop = top;
    };
    const raf = globalThis.requestAnimationFrame;
    if (typeof raf === "function")
      raf(apply);
    else
      setTimeout(apply, 0);
  };
  const refresh = async () => {
    const savedScroll = captureScroll();
    try {
      const [nextConfig, nextRuns] = await Promise.all([rpc().configGet({}), rpc().runList({})]);
      if (nextConfig?.config) {
        setConfig((previous) => mergeConfigRefs(previous, nextConfig.config));
      }
      const nextError = nextConfig?.error ?? "";
      if (nextError !== error())
        setError(nextError);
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
    } catch {}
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
        updatedAt: new Date().toISOString()
      };
      const result = await rpc().agentSave({
        agent: next
      });
      if (!result?.ok)
        return toast("Could not switch model", result?.error, "error");
      toast("Model switched", `${agent.name} -> ${model.providerID}/${model.modelID}`, "success");
      await refresh();
    } catch (cause) {
      toast("Could not switch model", message(cause), "error");
    }
  };
  import_solid_js.onMount(() => {
    refresh();
    loadModels();
    const offConfig = rpc().events.on("configChanged", () => void refresh());
    const offRuns = rpc().events.on("runsChanged", () => void refresh());
    const timer = setInterval(() => void refresh(), 4000);
    import_solid_js.onCleanup(() => {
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
    } catch {}
  };
  const toggle = async (agent, enabled) => {
    try {
      const result = await rpc().agentToggle({
        id: agent.id,
        enabled
      });
      if (!result?.ok)
        return toast("Could not update subagent", result?.error, "error");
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
    if (!confirmed)
      return false;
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
    ctx.dialogs.open((dialog) => import_web8.createComponent(AgentForm, {
      ctx,
      dialog,
      agent,
      onSaved: () => void refresh(),
      onDelete: agent ? async () => {
        if (await deleteAgent(agent))
          dialog.close();
      } : undefined
    }));
  };
  const setMode = async (mode) => {
    try {
      const result = await rpc().routingSet({
        mode
      });
      if (!result?.ok)
        return toast("Could not update routing", result?.error, "error");
      await refresh();
    } catch (cause) {
      toast("Could not update routing", message(cause), "error");
    }
  };
  const setMaxParallelNow = async (value) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed))
      return;
    const next = Math.max(1, Math.min(16, parsed));
    try {
      const result = await rpc().routingSet({
        maxParallel: next
      });
      if (!result?.ok)
        return toast("Could not update routing", result?.error, "error");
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
      if (!result?.ok)
        return toast("Could not update routing", result?.error, "error");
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
      if (!result?.ok)
        return toast("Could not update team style", result?.error, "error");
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
      if (!result?.ok)
        return toast("Could not cancel run", result?.error, "error");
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
    if (!confirmed)
      return;
    try {
      await rpc().runClear();
      await refresh();
    } catch (cause) {
      toast("Could not clear runs", message(cause), "error");
    }
  };
  const queuePosition = (runID) => runs().filter((run) => run.state === "queued").findIndex((run) => run.runID === runID) + 1;
  return import_web8.createComponent(ctx.ui.Dialog, {
    title: "Subagents",
    description: "Create helpers, pick where they run, and see what they are doing.",
    size: "x-large",
    get footer() {
      return import_web8.createComponent(ctx.ui.Button, {
        variant: "neutral",
        get onClick() {
          return props.dialog.close;
        },
        children: "Close"
      });
    },
    get children() {
      var _el$ = _tmpl$3(), _el$3 = _el$.firstChild, _el$4 = _el$3.firstChild, { firstChild: _el$5, nextSibling: _el$6 } = _el$4, { firstChild: _el$7, nextSibling: _el$8 } = _el$6, { firstChild: _el$9, nextSibling: _el$0 } = _el$8, _el$1 = _el$0.firstChild, _el$10 = _el$3.nextSibling, _el$11 = _el$10.firstChild, _el$12 = _el$11.nextSibling, _el$14 = _el$10.nextSibling, _el$15 = _el$14.firstChild, _el$16 = _el$15.nextSibling, _el$17 = _el$16.nextSibling, _el$18 = _el$17.nextSibling, _el$19 = _el$18.nextSibling, _el$20 = _el$14.nextSibling, _el$21 = _el$20.firstChild, _el$22 = _el$21.firstChild, _el$23 = _el$22.nextSibling, { firstChild: _el$24, nextSibling: _el$25 } = _el$23, _el$26 = _el$25.firstChild, _el$27 = _el$21.nextSibling;
      import_web7.use((el) => {
        rootEl = el;
      }, _el$);
      import_web6.insert(_el$, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return error();
        },
        get children() {
          var _el$2 = _tmpl$();
          import_web6.insert(_el$2, error);
          return _el$2;
        }
      }), _el$3);
      import_web6.insert(_el$3, import_web8.createComponent(ctx.ui.Button, {
        variant: "contrast",
        icon: "plus",
        onClick: () => openForm(null),
        children: "Add subagent"
      }), _el$4);
      import_web6.insert(_el$3, import_web8.createComponent(ctx.ui.Button, {
        icon: "refresh",
        onClick: () => void refresh(),
        children: "Refresh"
      }), _el$4);
      import_web6.insert(_el$4, () => agents().length, _el$5);
      import_web6.insert(_el$6, () => enabledAgents().length, _el$7);
      import_web6.insert(_el$8, runningCount, _el$9);
      import_web6.insert(_el$0, queuedCount, _el$1);
      import_web6.insert(_el$10, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return agents().length > 0;
        },
        get fallback() {
          return _tmpl$4();
        },
        get children() {
          var _el$13 = _tmpl$2();
          import_web6.insert(_el$13, import_web8.createComponent(import_solid_js.For, {
            get each() {
              return agents();
            },
            children: (agent) => (() => {
              var _el$30 = _tmpl$7(), _el$31 = _el$30.firstChild, _el$32 = _el$31.nextSibling, _el$33 = _el$32.firstChild, _el$34 = _el$33.firstChild, _el$35 = _el$34.nextSibling, _el$36 = _el$35.nextSibling, _el$37 = _el$33.nextSibling, _el$38 = _el$37.firstChild, _el$39 = _el$38.nextSibling, _el$40 = _el$39.nextSibling, _el$41 = _el$40.firstChild, _el$45 = _el$32.nextSibling;
              import_web6.insert(_el$31, import_web8.createComponent(ctx.ui.Switch, {
                get label() {
                  return `Enable ${agent.name}`;
                },
                hideLabel: true,
                get checked() {
                  return Boolean(agent.enabled);
                },
                onChange: (checked) => void toggle(agent, checked)
              }));
              import_web6.insert(_el$34, () => agent.name);
              import_web6.insert(_el$35, () => agent.role);
              import_web6.insert(_el$36, () => agent.enabled ? "Enabled" : "Off");
              import_web6.insert(_el$39, () => modelLabel(agent.model));
              import_web6.insert(_el$40, () => agent.id, null);
              import_web6.insert(_el$32, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return agent.description;
                },
                get children() {
                  var _el$42 = _tmpl$5();
                  import_web6.insert(_el$42, () => agent.description);
                  return _el$42;
                }
              }), null);
              import_web6.insert(_el$32, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return (agent.capabilities?.deniedSkills?.length ?? 0) + (agent.capabilities?.deniedMcp?.length ?? 0) + (agent.capabilities?.deniedPlugins?.length ?? 0) > 0;
                },
                get children() {
                  var _el$43 = _tmpl$6(), _el$44 = _el$43.firstChild;
                  import_web6.insert(_el$43, (() => {
                    var _c$ = import_web5.memo(() => (agent.capabilities?.deniedSkills?.length ?? 0) > 0);
                    return () => _c$() ? ` ${(agent.capabilities.deniedSkills ?? []).join(", ")} (skills)` : "";
                  })(), null);
                  import_web6.insert(_el$43, (() => {
                    var _c$2 = import_web5.memo(() => (agent.capabilities?.deniedMcp?.length ?? 0) > 0);
                    return () => _c$2() ? ` ${(agent.capabilities.deniedMcp ?? []).join(", ")} (MCP)` : "";
                  })(), null);
                  import_web6.insert(_el$43, (() => {
                    var _c$3 = import_web5.memo(() => (agent.capabilities?.deniedPlugins?.length ?? 0) > 0);
                    return () => _c$3() ? ` ${(agent.capabilities.deniedPlugins ?? []).join(", ")} (plugins)` : "";
                  })(), null);
                  return _el$43;
                }
              }), null);
              import_web6.insert(_el$32, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return lastModelFailure(agent.id);
                },
                children: (run) => {
                  const suggested = suggestFreeModel(agent.model ?? {});
                  return (() => {
                    var _el$46 = _tmpl$8(), _el$47 = _el$46.firstChild, _el$48 = _el$47.firstChild, _el$50 = _el$48.nextSibling, _el$49 = _el$50.nextSibling, _el$51 = _el$47.nextSibling;
                    import_web6.insert(_el$47, () => failureLabel(run().failureKind) || run().failureKind, _el$50);
                    import_web6.insert(_el$47, () => (run().error || "run failed").slice(0, 140), null);
                    import_web6.insert(_el$51, import_web8.createComponent(import_solid_js.Show, {
                      when: suggested,
                      get fallback() {
                        return _tmpl$9();
                      },
                      children: (m) => [(() => {
                        var _el$53 = _tmpl$0(), _el$54 = _el$53.firstChild, _el$57 = _el$54.nextSibling, _el$55 = _el$57.nextSibling, _el$58 = _el$55.nextSibling, _el$56 = _el$58.nextSibling;
                        import_web6.insert(_el$53, () => m().providerID, _el$57);
                        import_web6.insert(_el$53, () => m().modelID, _el$58);
                        return _el$53;
                      })(), import_web8.createComponent(ctx.ui.Button, {
                        size: "small",
                        variant: "contrast",
                        onClick: () => void switchAgentModel(agent, m()),
                        children: "Switch"
                      })]
                    }), null);
                    import_web6.insert(_el$51, import_web8.createComponent(ctx.ui.Button, {
                      size: "small",
                      onClick: () => openForm(agent),
                      children: "Edit"
                    }), null);
                    return _el$46;
                  })();
                }
              }), null);
              import_web6.insert(_el$45, import_web8.createComponent(ctx.ui.Button, {
                size: "small",
                onClick: () => openForm(agent),
                children: "Edit"
              }), null);
              import_web6.insert(_el$45, import_web8.createComponent(ctx.ui.Button, {
                size: "small",
                variant: "danger",
                onClick: () => void deleteAgent(agent),
                children: "Delete"
              }), null);
              import_web4.effect((_p$) => {
                var _v$16 = {
                  ...rowStyle,
                  opacity: agent.enabled ? 1 : 0.62
                }, _v$17 = badgeStyle, _v$18 = {
                  ...badgeStyle,
                  ...agent.enabled ? stateColors("completed") : stateColors("failed")
                };
                _p$.e = import_web3.style(_el$30, _v$16, _p$.e);
                _p$.t = import_web3.style(_el$35, _v$17, _p$.t);
                _p$.a = import_web3.style(_el$36, _v$18, _p$.a);
                return _p$;
              }, {
                e: undefined,
                t: undefined,
                a: undefined
              });
              return _el$30;
            })()
          }));
          return _el$13;
        }
      }), null);
      import_web6.insert(_el$18, import_web8.createComponent(ctx.ui.Select, {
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
      import_web6.insert(_el$18, import_web8.createComponent(ctx.ui.Select, {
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
      import_web6.insert(_el$18, import_web8.createComponent(ctx.ui.Select, {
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
      import_web6.insert(_el$18, import_web8.createComponent(ctx.ui.Select, {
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
      import_web6.insert(_el$23, runningCount, _el$24);
      import_web6.insert(_el$25, queuedCount, _el$26);
      import_web6.insert(_el$21, import_web8.createComponent(ctx.ui.Button, {
        size: "small",
        onClick: () => void clearRuns(),
        children: "Clear finished runs"
      }), null);
      import_web6.insert(_el$20, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return runs().length > 0;
        },
        get fallback() {
          return _tmpl$1();
        },
        get children() {
          var _el$28 = _tmpl$2();
          import_web6.insert(_el$28, import_web8.createComponent(import_solid_js.For, {
            get each() {
              return runs().slice(-12).reverse();
            },
            children: (run) => (() => {
              var _el$60 = _tmpl$14(), _el$61 = _el$60.firstChild, _el$62 = _el$61.firstChild, _el$63 = _el$62.firstChild, _el$64 = _el$63.nextSibling, _el$65 = _el$64.nextSibling, _el$68 = _el$62.nextSibling, { firstChild: _el$69, nextSibling: _el$72 } = _el$68, _el$73 = _el$72.nextSibling;
              import_web6.insert(_el$63, () => run.agentName);
              import_web6.insert(_el$64, () => stateLabel(String(run.state ?? "")));
              import_web6.insert(_el$65, () => runTiming(run));
              import_web6.insert(_el$62, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return run.state === "queued";
                },
                get children() {
                  var _el$66 = _tmpl$10(), _el$67 = _el$66.firstChild;
                  import_web6.insert(_el$66, () => queuePosition(run.runID), null);
                  return _el$66;
                }
              }), null);
              import_web6.insert(_el$68, () => modelLabel(run.actualModel ?? run.model), null);
              import_web6.insert(_el$68, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return import_web5.memo(() => !!(run.model && run.actualModel))() && !sameJson(run.model, run.actualModel);
                },
                get children() {
                  var _el$70 = _tmpl$11(), _el$71 = _el$70.firstChild;
                  import_web6.insert(_el$70, () => modelLabel(run.model), null);
                  return _el$70;
                }
              }), null);
              import_web6.insert(_el$72, () => run.task);
              import_web6.insert(_el$73, (() => {
                var _c$4 = import_web5.memo(() => !!run.error);
                return () => _c$4() ? `Problem${failureLabel(run.failureKind) ? ` (${failureLabel(run.failureKind)})` : ""}: ${run.error}` : import_web5.memo(() => run.state === "running")() ? import_web5.memo(() => !!run.summary)() ? `Working: ${run.summary}` : run.phase ?? "Working..." : import_web5.memo(() => run.state === "queued")() ? "Waiting in queue" : run.summary || "Finished";
              })());
              import_web6.insert(_el$61, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return run.sessionID || run.groupID;
                },
                get children() {
                  var _el$74 = _tmpl$12();
                  import_web6.insert(_el$74, (() => {
                    var _c$5 = import_web5.memo(() => !!run.sessionID);
                    return () => _c$5() ? `Session ${String(run.sessionID).slice(0, 22)}…` : "";
                  })(), null);
                  import_web6.insert(_el$74, (() => {
                    var _c$6 = import_web5.memo(() => !!run.groupID);
                    return () => _c$6() ? ` · Team ${run.groupID}` : "";
                  })(), null);
                  return _el$74;
                }
              }), null);
              import_web6.insert(_el$60, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return run.state === "queued" || run.state === "running";
                },
                get children() {
                  var _el$75 = _tmpl$13();
                  import_web6.insert(_el$75, import_web8.createComponent(ctx.ui.Button, {
                    size: "small",
                    variant: "danger",
                    onClick: () => void cancel(run),
                    children: "Cancel"
                  }));
                  return _el$75;
                }
              }), null);
              import_web4.effect((_p$) => {
                var _v$19 = rowStyle, _v$20 = {
                  ...badgeStyle,
                  ...stateColors(String(run.state ?? ""))
                };
                _p$.e = import_web3.style(_el$60, _v$19, _p$.e);
                _p$.t = import_web3.style(_el$64, _v$20, _p$.t);
                return _p$;
              }, {
                e: undefined,
                t: undefined
              });
              return _el$60;
            })()
          }));
          return _el$28;
        }
      }), null);
      import_web4.effect((_p$) => {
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
        _p$.e = import_web3.style(_el$4, _v$, _p$.e);
        _p$.t = import_web3.style(_el$6, _v$2, _p$.t);
        _p$.a = import_web3.style(_el$8, _v$3, _p$.a);
        _p$.o = import_web3.style(_el$0, _v$4, _p$.o);
        _p$.i = import_web3.style(_el$10, _v$5, _p$.i);
        _p$.n = import_web3.style(_el$11, _v$6, _p$.n);
        _p$.s = import_web3.style(_el$12, _v$7, _p$.s);
        _p$.h = import_web3.style(_el$14, _v$8, _p$.h);
        _p$.r = import_web3.style(_el$15, _v$9, _p$.r);
        _p$.d = import_web3.style(_el$16, _v$0, _p$.d);
        _p$.l = import_web3.style(_el$17, _v$1, _p$.l);
        _p$.u = import_web3.style(_el$19, _v$10, _p$.u);
        _p$.c = import_web3.style(_el$20, _v$11, _p$.c);
        _p$.w = import_web3.style(_el$22, _v$12, _p$.w);
        _p$.m = import_web3.style(_el$23, _v$13, _p$.m);
        _p$.f = import_web3.style(_el$25, _v$14, _p$.f);
        _p$.y = import_web3.style(_el$27, _v$15, _p$.y);
        return _p$;
      }, {
        e: undefined,
        t: undefined,
        a: undefined,
        o: undefined,
        i: undefined,
        n: undefined,
        s: undefined,
        h: undefined,
        r: undefined,
        d: undefined,
        l: undefined,
        u: undefined,
        c: undefined,
        w: undefined,
        m: undefined,
        f: undefined,
        y: undefined
      });
      return _el$;
    }
  });
}
function AgentForm(props) {
  const ctx = props.ctx;
  const rpc = () => client(ctx);
  const existing = props.agent;
  const [name, setName] = import_solid_js.createSignal(String(existing?.name ?? ""));
  const [description, setDescription] = import_solid_js.createSignal(String(existing?.description ?? ""));
  const [role, setRole] = import_solid_js.createSignal(String(existing?.role ?? "research"));
  const [providerID, setProviderID] = import_solid_js.createSignal(String(existing?.model?.providerID ?? ""));
  const [modelID, setModelID] = import_solid_js.createSignal(String(existing?.model?.modelID ?? ""));
  const [variant, setVariant] = import_solid_js.createSignal(String(existing?.model?.variant ?? ""));
  const [instructions, setInstructions] = import_solid_js.createSignal(String(existing?.instructions ?? ""));
  const [keywords, setKeywords] = import_solid_js.createSignal((Array.isArray(existing?.keywords) ? existing.keywords : []).join(", "));
  const [saving, setSaving] = import_solid_js.createSignal(false);
  const [error, setError] = import_solid_js.createSignal("");
  const [models, setModels] = import_solid_js.createSignal([]);
  const [modelsError, setModelsError] = import_solid_js.createSignal("");
  const [modelQuery, setModelQuery] = import_solid_js.createSignal("");
  const [modelPick, setModelPick] = import_solid_js.createSignal(existing?.model?.providerID && existing?.model?.modelID ? `${existing.model.providerID}/${existing.model.modelID}` : "");
  const [deniedSkills, setDeniedSkills] = import_solid_js.createSignal([...existing?.capabilities?.deniedSkills ?? []]);
  const [deniedMcp, setDeniedMcp] = import_solid_js.createSignal([...existing?.capabilities?.deniedMcp ?? []]);
  const [deniedPlugins, setDeniedPlugins] = import_solid_js.createSignal([...existing?.capabilities?.deniedPlugins ?? []]);
  const [catalogSkills, setCatalogSkills] = import_solid_js.createSignal([]);
  const [catalogMcp, setCatalogMcp] = import_solid_js.createSignal([]);
  const [catalogPlugins, setCatalogPlugins] = import_solid_js.createSignal([]);
  const [catalogError, setCatalogError] = import_solid_js.createSignal("");
  const [capQuery, setCapQuery] = import_solid_js.createSignal("");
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
      if (normalized.length === 0)
        setModelsError("No models were returned. You can enter a model manually below.");
    } catch (e) {
      setModelsError(message(e));
    }
  };
  const loadCatalog = async () => {
    try {
      const result = await rpc().catalogGet({});
      if (Array.isArray(result?.skills))
        setCatalogSkills(result.skills);
      if (Array.isArray(result?.mcp))
        setCatalogMcp(result.mcp);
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
      if (result?.error)
        setCatalogError(String(result.error));
    } catch {
      await loadModels();
    }
  };
  import_solid_js.onMount(() => {
    loadCatalog();
  });
  const selectedModelInfo = import_solid_js.createMemo(() => {
    const p = providerID().trim();
    const m = modelID().trim();
    if (!p || !m)
      return;
    return models().find((entry) => entry.providerID === p && entry.modelID === m);
  });
  const variantOptions = import_solid_js.createMemo(() => {
    const info = selectedModelInfo();
    const list = [...info?.variants ?? []];
    const current = variant().trim();
    if (current && !list.includes(current))
      list.unshift(current);
    return list;
  });
  const applyPreset = () => {
    const preset = ROLE_PRESETS[role()];
    if (!preset)
      return;
    setDescription(preset.description);
    setInstructions(preset.instructions);
    setKeywords(preset.keywords.join(", "));
  };
  const toggleDenied = (setter, current, key, allowed) => {
    const list = current();
    setter(allowed ? list.filter((entry) => entry !== key) : [...new Set([...list, key])]);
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
  const filteredModels = import_solid_js.createMemo(() => {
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
    if (idx <= 0)
      return;
    const nextProvider = value.slice(0, idx);
    const nextModel = value.slice(idx + 1);
    setProviderID(nextProvider);
    setModelID(nextModel);
    const info = models().find((entry) => entry.providerID === nextProvider && entry.modelID === nextModel);
    const variants = info?.variants ?? [];
    const current = variant().trim();
    if (current && variants.length > 0 && !variants.includes(current))
      setVariant("");
  };
  const save = async () => {
    const trimmedName = name().trim();
    if (!trimmedName)
      return setError("Name is required.");
    const model = providerID().trim() && modelID().trim() ? {
      providerID: providerID().trim(),
      modelID: modelID().trim(),
      ...variant().trim() ? {
        variant: variant().trim()
      } : {}
    } : null;
    const now = new Date().toISOString();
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
  const filteredSkills = import_solid_js.createMemo(() => {
    const q = capQuery().trim().toLowerCase();
    const all = catalogSkills();
    return q ? all.filter((s) => `${s.id} ${s.name} ${s.description}`.toLowerCase().includes(q)) : all;
  });
  const filteredMcp = import_solid_js.createMemo(() => {
    const q = capQuery().trim().toLowerCase();
    const all = catalogMcp();
    return q ? all.filter((s) => `${s.name} ${s.title} ${s.status}`.toLowerCase().includes(q)) : all;
  });
  const filteredPlugins = import_solid_js.createMemo(() => {
    const q = capQuery().trim().toLowerCase();
    const all = catalogPlugins();
    return q ? all.filter((s) => `${s.id} ${s.status}`.toLowerCase().includes(q)) : all;
  });
  const capabilityGroup = (title, hint, children) => (() => {
    var _el$76 = _tmpl$15(), _el$77 = _el$76.firstChild, _el$78 = _el$77.nextSibling, _el$79 = _el$78.nextSibling;
    import_web6.insert(_el$77, title);
    import_web6.insert(_el$78, hint);
    import_web6.insert(_el$79, children);
    import_web4.effect((_$p) => import_web3.style(_el$78, labelStyle, _$p));
    return _el$76;
  })();
  return import_web8.createComponent(ctx.ui.Dialog, {
    title: existing ? "Edit subagent" : "Add subagent",
    size: "large",
    get footer() {
      return (() => {
        var _el$123 = _tmpl$22(), _el$124 = _el$123.firstChild, _el$125 = _el$124.nextSibling;
        import_web6.insert(_el$124, import_web8.createComponent(import_solid_js.Show, {
          get when() {
            return Boolean(existing && props.onDelete);
          },
          get children() {
            return import_web8.createComponent(ctx.ui.Button, {
              variant: "danger",
              onClick: () => props.onDelete?.(),
              children: "Delete subagent"
            });
          }
        }));
        import_web6.insert(_el$125, import_web8.createComponent(ctx.ui.Button, {
          get onClick() {
            return props.dialog.close;
          },
          children: "Cancel"
        }), null);
        import_web6.insert(_el$125, import_web8.createComponent(ctx.ui.Button, {
          variant: "contrast",
          get busy() {
            return saving();
          },
          onClick: () => void save(),
          children: "Save"
        }), null);
        return _el$123;
      })();
    },
    get children() {
      var _el$80 = _tmpl$21(), _el$82 = _el$80.firstChild, _el$83 = _el$82.firstChild, _el$84 = _el$83.nextSibling, _el$85 = _el$82.nextSibling, _el$86 = _el$85.firstChild, _el$88 = _el$86.nextSibling, { firstChild: _el$89, nextSibling: _el$90 } = _el$88, _el$91 = _el$90.firstChild, _el$92 = _el$91.nextSibling, _el$93 = _el$90.nextSibling, _el$94 = _el$85.nextSibling, _el$95 = _el$94.firstChild, _el$96 = _el$95.nextSibling, _el$97 = _el$96.nextSibling, _el$98 = _el$97.firstChild, _el$99 = _el$98.nextSibling, { firstChild: _el$100, nextSibling: _el$101 } = _el$99, _el$102 = _el$101.firstChild, _el$103 = _el$102.nextSibling, _el$104 = _el$103.nextSibling, _el$107 = _el$101.nextSibling, _el$108 = _el$107.firstChild, _el$109 = _el$108.nextSibling, _el$110 = _el$97.nextSibling, _el$111 = _el$110.firstChild, _el$112 = _el$111.nextSibling, _el$113 = _el$112.nextSibling, _el$114 = _el$113.firstChild, _el$115 = _el$114.nextSibling, _el$116 = _el$115.nextSibling, _el$117 = _el$94.nextSibling, _el$118 = _el$117.firstChild, _el$119 = _el$118.nextSibling, _el$120 = _el$119.nextSibling;
      import_web6.insert(_el$80, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return error();
        },
        get children() {
          var _el$81 = _tmpl$16();
          import_web6.insert(_el$81, error);
          return _el$81;
        }
      }), _el$82);
      import_web6.insert(_el$84, import_web8.createComponent(ctx.ui.TextInput, {
        label: "Name",
        get value() {
          return name();
        },
        onInput: setName,
        autofocus: true
      }), null);
      import_web6.insert(_el$84, import_web8.createComponent(ctx.ui.TextInput, {
        label: "Description",
        placeholder: "What this subagent is for (e.g. debug, design, docs)",
        get value() {
          return description();
        },
        onInput: setDescription
      }), null);
      import_web6.insert(_el$85, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return ROLE_PRESETS[role()]?.description;
        },
        get children() {
          var _el$87 = _tmpl$17();
          import_web6.insert(_el$87, () => ROLE_PRESETS[role()]?.description);
          import_web4.effect((_$p) => import_web3.style(_el$87, labelStyle, _$p));
          return _el$87;
        }
      }), _el$88);
      import_web6.insert(_el$89, import_web8.createComponent(ctx.ui.Select, {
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
      import_web6.insert(_el$88, import_web8.createComponent(ctx.ui.Button, {
        size: "small",
        onClick: applyPreset,
        children: "Apply role preset"
      }), null);
      _el$92.$$input = (event) => setInstructions(event.currentTarget.value);
      import_web6.insert(_el$93, import_web8.createComponent(ctx.ui.TextInput, {
        label: "Keywords (routing hints)",
        placeholder: "comma separated, e.g. debug, error, stacktrace",
        get value() {
          return keywords();
        },
        onInput: setKeywords
      }));
      _el$98.$$input = (e) => setModelQuery(e.currentTarget.value);
      _el$99.addEventListener("change", (e) => pickModel(e.currentTarget.value));
      import_web6.insert(_el$99, import_web8.createComponent(import_solid_js.For, {
        get each() {
          return filteredModels();
        },
        children: (m) => {
          const val = `${m.providerID}/${m.modelID}`;
          const label = m.manual ? `${m.providerID} / ${m.modelID} (manual entry)` : `${m.providerID} / ${m.name}  (${m.modelID})`;
          return (() => {
            var _el$126 = _tmpl$23();
            _el$126.value = val;
            import_web6.insert(_el$126, label);
            return _el$126;
          })();
        }
      }), null);
      import_web6.insert(_el$103, () => modelValue() || "Session default (inherit)");
      import_web6.insert(_el$101, (() => {
        var _c$7 = import_web5.memo(() => !!selectedModelInfo()?.name);
        return () => _c$7() ? [" · ", import_web5.memo(() => selectedModelInfo().name)] : null;
      })(), _el$104);
      import_web6.insert(_el$101, (() => {
        var _c$8 = import_web5.memo(() => !!models().length);
        return () => _c$8() ? `${filteredModels().length}/${models().length} shown` : modelsError() ? "Model list unavailable" : "Loading models...";
      })(), null);
      import_web6.insert(_el$97, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return modelsError();
        },
        get children() {
          var _el$105 = _tmpl$18();
          import_web6.insert(_el$105, modelsError);
          return _el$105;
        }
      }), _el$107);
      import_web6.insert(_el$97, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return variantOptions().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$127 = _tmpl$24();
            import_web4.effect((_$p) => import_web3.style(_el$127, {
              ...labelStyle
            }, _$p));
            return _el$127;
          })();
        },
        get children() {
          var _el$106 = _tmpl$19();
          import_web6.insert(_el$106, import_web8.createComponent(ctx.ui.Select, {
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
          return _el$106;
        }
      }), _el$107);
      import_web6.insert(_el$109, () => modelLabel(modelValue() ? {
        providerID: providerID().trim(),
        modelID: modelID().trim(),
        ...variant().trim() ? {
          variant: variant().trim()
        } : {}
      } : null));
      import_web6.insert(_el$114, import_web8.createComponent(ctx.ui.TextInput, {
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
      import_web6.insert(_el$115, import_web8.createComponent(ctx.ui.TextInput, {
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
      import_web6.insert(_el$116, import_web8.createComponent(ctx.ui.TextInput, {
        label: "Variant",
        placeholder: "optional",
        get value() {
          return variant();
        },
        onInput: setVariant
      }));
      _el$120.$$input = (e) => setCapQuery(e.currentTarget.value);
      import_web6.insert(_el$117, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return catalogError();
        },
        get children() {
          var _el$121 = _tmpl$20(), _el$122 = _el$121.firstChild;
          import_web6.insert(_el$121, catalogError, null);
          return _el$121;
        }
      }), null);
      import_web6.insert(_el$117, () => capabilityGroup("Skills", "Installed skills this subagent may load.", import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return filteredSkills().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$128 = _tmpl$25();
            import_web4.effect((_$p) => import_web3.style(_el$128, labelStyle, _$p));
            return _el$128;
          })();
        },
        get children() {
          return import_web8.createComponent(import_solid_js.For, {
            get each() {
              return filteredSkills();
            },
            children: (skill) => (() => {
              var _el$129 = _tmpl$27(), _el$130 = _el$129.firstChild, _el$131 = _el$130.nextSibling, _el$132 = _el$131.firstChild, _el$133 = _el$132.nextSibling;
              _el$130.addEventListener("change", (e) => toggleDenied(setDeniedSkills, deniedSkills, skill.id, e.currentTarget.checked));
              import_web6.insert(_el$132, () => skill.name || skill.id);
              import_web6.insert(_el$133, () => skill.id);
              import_web6.insert(_el$131, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return skill.description;
                },
                get children() {
                  var _el$134 = _tmpl$26();
                  import_web6.insert(_el$134, () => String(skill.description).slice(0, 140));
                  return _el$134;
                }
              }), null);
              import_web4.effect(() => _el$130.checked = !deniedSkills().includes(skill.id));
              return _el$129;
            })()
          });
        }
      })), null);
      import_web6.insert(_el$117, () => capabilityGroup("MCP servers", "Installed MCP servers this subagent may use.", import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return filteredMcp().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$135 = _tmpl$28();
            import_web4.effect((_$p) => import_web3.style(_el$135, labelStyle, _$p));
            return _el$135;
          })();
        },
        get children() {
          return import_web8.createComponent(import_solid_js.For, {
            get each() {
              return filteredMcp();
            },
            children: (server) => (() => {
              var _el$136 = _tmpl$29(), _el$137 = _el$136.firstChild, _el$138 = _el$137.nextSibling, _el$139 = _el$138.firstChild, _el$140 = _el$139.nextSibling, _el$141 = _el$140.nextSibling;
              _el$137.addEventListener("change", (e) => toggleDenied(setDeniedMcp, deniedMcp, server.name, e.currentTarget.checked));
              import_web6.insert(_el$139, () => server.title || server.name);
              import_web6.insert(_el$140, () => server.name);
              import_web6.insert(_el$141, () => server.status);
              import_web4.effect(() => _el$137.checked = !deniedMcp().includes(server.name));
              return _el$136;
            })()
          });
        }
      })), null);
      import_web6.insert(_el$117, () => capabilityGroup("Plugins", "Installed (non-built-in) plugins this subagent may use.", import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return filteredPlugins().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$142 = _tmpl$30();
            import_web4.effect((_$p) => import_web3.style(_el$142, labelStyle, _$p));
            return _el$142;
          })();
        },
        get children() {
          return import_web8.createComponent(import_solid_js.For, {
            get each() {
              return filteredPlugins();
            },
            children: (plugin) => (() => {
              var _el$143 = _tmpl$31(), _el$144 = _el$143.firstChild, _el$145 = _el$144.nextSibling, _el$146 = _el$145.nextSibling;
              _el$144.addEventListener("change", (e) => toggleDenied(setDeniedPlugins, deniedPlugins, plugin.id, e.currentTarget.checked));
              import_web6.insert(_el$145, () => plugin.id);
              import_web6.insert(_el$146, () => plugin.status);
              import_web4.effect(() => _el$144.checked = !deniedPlugins().includes(plugin.id));
              return _el$143;
            })()
          });
        }
      })), null);
      import_web4.effect((_p$) => {
        var _v$21 = headingStyle, _v$22 = headingStyle, _v$23 = headingStyle, _v$24 = capInputStyle, _v$25 = {
          ...labelStyle
        }, _v$26 = headingStyle, _v$27 = labelStyle, _v$28 = {
          ...capInputStyle
        };
        _p$.e = import_web3.style(_el$83, _v$21, _p$.e);
        _p$.t = import_web3.style(_el$86, _v$22, _p$.t);
        _p$.a = import_web3.style(_el$95, _v$23, _p$.a);
        _p$.o = import_web3.style(_el$98, _v$24, _p$.o);
        _p$.i = import_web3.style(_el$112, _v$25, _p$.i);
        _p$.n = import_web3.style(_el$118, _v$26, _p$.n);
        _p$.s = import_web3.style(_el$119, _v$27, _p$.s);
        _p$.h = import_web3.style(_el$120, _v$28, _p$.h);
        return _p$;
      }, {
        e: undefined,
        t: undefined,
        a: undefined,
        o: undefined,
        i: undefined,
        n: undefined,
        s: undefined,
        h: undefined
      });
      import_web4.effect(() => _el$92.value = instructions());
      import_web4.effect(() => _el$98.value = modelQuery());
      import_web4.effect(() => _el$99.value = modelPick());
      import_web4.effect(() => _el$120.value = capQuery());
      return _el$80;
    }
  });
}
var __gui_build_default = {
  setup(ctx) {
    const [active, setActive] = import_solid_js.createSignal(0);
    const [attention, setAttention] = import_solid_js.createSignal(0);
    const [management, setManagement] = import_solid_js.createSignal("manager");
    const loadManagement = async () => {
      try {
        const result = await client(ctx).configGet({});
        setManagement(teamModeValue(result?.config?.routing?.management));
      } catch {}
    };
    const setTeamMode = async (value) => {
      const previous = management();
      setManagement(value);
      try {
        const result = await client(ctx).routingSet({
          management: value
        });
        if (!result?.ok)
          throw new Error(result?.error ?? "Could not update team style.");
      } catch (cause) {
        setManagement(previous);
        try {
          ctx.toast.show({
            title: "Could not update team style",
            description: message(cause),
            variant: "error"
          });
        } catch {}
      }
    };
    const tick = async () => {
      try {
        const result = await client(ctx).runList({});
        const list = result?.runs ?? [];
        setActive(list.filter((run) => run.state === "running" || run.state === "queued").length);
        const bad = new Set(list.filter((run) => run.state === "failed" && ["rate_limit", "model_unavailable", "model_not_found"].includes(String(run.failureKind ?? ""))).map((run) => String(run.agentID ?? "")));
        setAttention(bad.size);
      } catch {}
    };
    tick();
    loadManagement();
    const timer = setInterval(() => void tick(), 5000);
    let offConfig = () => {
      return;
    };
    try {
      offConfig = client(ctx).events.on("configChanged", () => void loadManagement());
    } catch {}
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
            label: "Manage subagents…",
            detail: "Open the manager",
            run: open
          }]
        })
      }));
    } catch {}
    return () => {
      offConfig();
      clearInterval(timer);
    };
  }
};
import_web2.delegateEvents(["input"]);
