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
var import_web9 = require("solid-js/web");
var import_web10 = require("solid-js/web");
var import_solid_js = require("solid-js");

// .gui-build/src/gui-contract.js
var SUBAGENTS_RPC = {
  id: "subagents",
  methods: {
    configGet: {},
    configReload: {},
    catalogGet: {},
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
    instructions: "You are a research subagent. Gather evidence before answering, prefer primary sources, and finish with a short summary that lists the sources you used."
  },
  debug: {
    description: "Diagnoses failures and proposes minimal fixes",
    instructions: "You are a debugging subagent. Reproduce the problem, isolate the root cause, and report the smallest viable fix with the evidence that supports it. Do not refactor unrelated code."
  },
  "code-review": {
    description: "Reviews changes for correctness and risk",
    instructions: "You are a code review subagent. Focus on correctness, edge cases, security, and missing tests. Report findings ordered by severity with file and line references."
  },
  testing: {
    description: "Writes and runs focused tests",
    instructions: "You are a testing subagent. Cover behavior and edge cases, keep tests deterministic, and report exact commands with their results. Never weaken an existing assertion to make a test pass."
  },
  custom: {
    description: "Custom subagent",
    instructions: ""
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
  if (kind === "timeout") return "Timed out";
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
var _tmpl$2 = /* @__PURE__ */ (0, import_web.template)(`<div style="display:flex;align-items:center;gap:8px;padding:2px 0 8px 0;flex-wrap:wrap"><span style="font-family:ui-monospace, monospace;word-break:break-all">Config: `);
var _tmpl$3 = /* @__PURE__ */ (0, import_web.template)(`<div style="font-family:ui-monospace, monospace;word-break:break-all;padding-bottom:6px">Shared: <!> \xB7 <!> shared agent(s). Project config overrides shared on conflicts.`);
var _tmpl$4 = /* @__PURE__ */ (0, import_web.template)(`<div style="font-size:12px;color:var(--warning, #d69b45);padding-bottom:6px">Config warning: `);
var _tmpl$5 = /* @__PURE__ */ (0, import_web.template)(`<div><div>Live now</div><div> running \xB7 <!> queued \u2014 updates live.</div><div style=margin-top:8px>`);
var _tmpl$6 = /* @__PURE__ */ (0, import_web.template)(`<div style=margin-top:10px>`);
var _tmpl$7 = /* @__PURE__ */ (0, import_web.template)(`<div style="margin-top:6px;color:var(--danger, #d64545)">New session every run, and finished sessions are kept \u2014 they will pile up in the sidebar. Per-agent reuse avoids this.`);
var _tmpl$8 = /* @__PURE__ */ (0, import_web.template)(`<div style=display:flex;flex-direction:column;gap:4px><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:4px 0 12px 0"><span> total</span><span> enabled</span><span> running</span><span> queued</span></div><div><div>Agents</div><div>Off agents cannot run. Edit changes model, role, rules, and capabilities. Delete removes the agent for good.</div></div><div><div>Routing</div><div>How subagents are picked, how the assistant works with them, and how their sessions are reused.</div><div style=margin-top:4px>Manager plans and verifies; Cowork works alongside the team; Split gives each agent its own subtask.</div><div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:12px;margin-top:10px;align-items:end"><div><div style=font-weight:600;margin-bottom:4px>Routing mode</div></div><div><div style=font-weight:600;margin-bottom:4px>Team style</div></div><div><div style=font-weight:600;margin-bottom:4px>Session reuse</div></div><div><div style=font-weight:600;margin-bottom:4px>Max parallel runs</div></div><div><div style=font-weight:600;margin-bottom:4px>Run timeout</div></div><div><div style=font-weight:600;margin-bottom:4px>Retry transient failures</div></div><div><div style=font-weight:600;margin-bottom:4px>Finished sessions</div></div></div><div style=margin-top:6px>Extra runs wait in queue until a slot frees. Runs start from chat with your team style.</div></div><div><div style=display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap><div>Recent runs</div><span> running</span><span> queued</span></div><div>Live session status. Running tasks can be cancelled.`);
var _tmpl$9 = /* @__PURE__ */ (0, import_web.template)(`<span style=opacity:0.7;font-size:11px>#<!> in queue`);
var _tmpl$0 = /* @__PURE__ */ (0, import_web.template)(`<div style="font-size:12px;margin-top:2px;font-family:ui-monospace, monospace;white-space:pre-wrap;word-break:break-all">`);
var _tmpl$1 = /* @__PURE__ */ (0, import_web.template)(`<div style="display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid rgba(128,128,128,0.16)"><span style=width:8px;height:8px;border-radius:50%;margin-top:5px;flex:none></span><div style=flex:1;min-width:0><div style=display:flex;gap:8px;align-items:center;flex-wrap:wrap><strong style=font-size:13px></strong><span></span><span style="opacity:0.72;font-size:11px;font-family:ui-monospace, monospace"></span><span style=opacity:0.7;font-size:11px></span></div><div style=opacity:0.75;font-size:12px;margin-top:2px></div></div><div style=display:flex;flex-direction:column;gap:6px>`);
var _tmpl$10 = /* @__PURE__ */ (0, import_web.template)(`<div style="opacity:0.65;padding:12px 0">No subagents yet. Add one to get started.`);
var _tmpl$11 = /* @__PURE__ */ (0, import_web.template)(`<span>`);
var _tmpl$12 = /* @__PURE__ */ (0, import_web.template)(`<span>Model not found`);
var _tmpl$13 = /* @__PURE__ */ (0, import_web.template)(`<div style=opacity:0.68;font-size:12px;margin-top:3px>`);
var _tmpl$14 = /* @__PURE__ */ (0, import_web.template)(`<div style=opacity:0.72;font-size:12px;margin-top:3px>Blocked:`);
var _tmpl$15 = /* @__PURE__ */ (0, import_web.template)(`<div><div style=padding-top:2px></div><div style=flex:1;min-width:0><div style=display:flex;gap:8px;align-items:center;flex-wrap:wrap><span style=font-weight:650;font-size:15px></span><span></span><span></span></div><div style=font-size:12px;margin-top:4px><span style=opacity:0.62>Model: </span><strong></strong><span style="opacity:0.5;margin-left:8px;font-family:ui-monospace, monospace">subagent_</span></div></div><div style=padding-top:2px;display:flex;flex-direction:column;gap:6px>`);
var _tmpl$16 = /* @__PURE__ */ (0, import_web.template)(`<div style="margin-top:6px;padding:6px 8px;border-radius:8px;border:1px solid rgba(214,69,69,0.35);background-color:rgba(214,69,69,0.08);font-size:12px"><div style="color:var(--danger, #d64545)">Model issue (<!>): </div><div style=display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap>`);
var _tmpl$17 = /* @__PURE__ */ (0, import_web.template)(`<span style=opacity:0.7>No free alternative found in model list. Open Edit to change model.`);
var _tmpl$18 = /* @__PURE__ */ (0, import_web.template)(`<span style=opacity:0.8>Switch to <!>/<!>?`);
var _tmpl$19 = /* @__PURE__ */ (0, import_web.template)(`<div style="opacity:0.65;padding:12px 0">No runs yet.`);
var _tmpl$20 = /* @__PURE__ */ (0, import_web.template)(`<span>attempt `);
var _tmpl$21 = /* @__PURE__ */ (0, import_web.template)(`<span style=opacity:0.7;font-size:11px>Queue #`);
var _tmpl$22 = /* @__PURE__ */ (0, import_web.template)(`<span style="color:var(--danger, #d64545);margin-left:6px">configured `);
var _tmpl$23 = /* @__PURE__ */ (0, import_web.template)(`<div style="opacity:0.55;font-size:11px;margin-top:3px;font-family:ui-monospace, monospace">`);
var _tmpl$24 = /* @__PURE__ */ (0, import_web.template)(`<div><div style=flex:1;min-width:0><div style=display:flex;gap:8px;align-items:center;flex-wrap:wrap><strong style=font-size:13px></strong><span></span><span style=opacity:0.7;font-size:11px></span></div><div style=opacity:0.82;font-size:12px;margin-top:4px><span style=opacity:0.62>Model: </span></div><div style=opacity:0.78;font-size:12px;margin-top:4px></div><div style=opacity:0.7;font-size:12px;margin-top:3px;white-space:pre-wrap></div></div><div style=padding-top:2px;display:flex;flex-direction:column;gap:6px>`);
var _tmpl$25 = /* @__PURE__ */ (0, import_web.template)(`<div style=margin-top:10px><div style=font-size:13px;font-weight:600></div><div></div><div style="margin-top:6px;max-height:180px;overflow:auto;border:1px solid rgba(128,128,128,0.20);border-radius:8px;padding:8px 10px">`);
var _tmpl$26 = /* @__PURE__ */ (0, import_web.template)(`<div style="color:var(--danger, #d64545);font-size:13px">`);
var _tmpl$27 = /* @__PURE__ */ (0, import_web.template)(`<div>`);
var _tmpl$28 = /* @__PURE__ */ (0, import_web.template)(`<div style="font-size:12px;color:var(--danger, #d64545)">`);
var _tmpl$29 = /* @__PURE__ */ (0, import_web.template)(`<div style=margin-top:4px><div style=font-weight:600;margin-bottom:4px>Variant`);
var _tmpl$30 = /* @__PURE__ */ (0, import_web.template)(`<div style="font-size:12px;color:var(--danger, #d64545);margin-top:6px">Catalog: `);
var _tmpl$31 = /* @__PURE__ */ (0, import_web.template)(`<div style=display:flex;flex-direction:column;gap:14px><div><div>Identity</div><div style=display:flex;flex-direction:column;gap:10px;margin-top:8px><div><div style=font-weight:600;margin-bottom:4px>Name</div></div><div><div style=font-weight:600;margin-bottom:4px>Description</div></div></div></div><div><div>Role &amp; rules</div><div style=display:flex;gap:10px;align-items:end;flex-wrap:wrap;margin-top:8px><div style="flex:1 1 200px"><div style=font-weight:600;margin-bottom:4px>Role</div></div></div><div style=margin-top:6px>Role selects a preset and acts as a routing hint. The model follows the rules below.</div><label style=display:flex;flex-direction:column;gap:4px;font-size:13px;margin-top:10px><span style=opacity:0.75>Rules \u2014 mandatory instructions for this subagent (system prompt)</span><textarea rows=5 style="width:100%;resize:vertical;padding:8px;border-radius:6px;border:1px solid rgba(128, 128, 128, 0.3);background-color:rgba(127,127,127,0.05);color:inherit;font:inherit"></textarea></label></div><div><div>Model &amp; variant</div><div style=font-size:12px;opacity:0.7>Pick a model from your configured providers. If the model supports variants (low / medium / high \u2026), pick one below \u2014 it is saved with the model and used for every run.</div><div style=display:flex;flex-direction:column;gap:6px;margin-top:8px><input placeholder="Filter models (gemini, deepseek, nemotron, ...)"><select size=8 style="width:100%;padding:4px;border-radius:6px;border:1px solid rgba(128,128,128,0.35);background-color:rgba(127,127,127,0.08);color:inherit;font:inherit;min-height:180px"><option value>Session default (inherit)</option></select><div style=font-size:12px;opacity:0.75>Selected model: <strong></strong> \xB7 </div><div style=font-size:12px;opacity:0.75>Will run: <strong></strong></div></div><details style=margin-top:8px><summary style=cursor:pointer;font-size:13px;opacity:0.75>Manual model entry (fallback)</summary><div style=margin-top:8px>Use this only if your model does not appear in the list. The selected model above updates from these fields.</div><div style=display:flex;gap:10px;flex-wrap:wrap;margin-top:8px><div style=flex:1;min-width:160px></div><div style=flex:1;min-width:160px></div><div style=width:150px></div></div></details></div><div><div>Capabilities</div><div>Checked items are available to this subagent. Uncheck to block it for this agent only \u2014 other agents and the main session are unaffected.</div><input placeholder="Filter skills, MCP servers, plugins\u2026"style=margin-top:8px>`);
var _tmpl$32 = /* @__PURE__ */ (0, import_web.template)(`<div style=display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap><div></div><div style=display:flex;gap:8px>`);
var _tmpl$33 = /* @__PURE__ */ (0, import_web.template)(`<option>`);
var _tmpl$34 = /* @__PURE__ */ (0, import_web.template)(`<div style=margin-top:4px>This model has no variants. Variant appears automatically for models that support it.`);
var _tmpl$35 = /* @__PURE__ */ (0, import_web.template)(`<div>No skills found.`);
var _tmpl$36 = /* @__PURE__ */ (0, import_web.template)(`<div style=opacity:0.65;font-size:12px>`);
var _tmpl$37 = /* @__PURE__ */ (0, import_web.template)(`<label style="display:flex;gap:8px;align-items:flex-start;padding:4px 0;cursor:pointer"><input type=checkbox style=margin-top:2px><span><strong style=font-size:13px></strong><span style="opacity:0.55;font-size:11px;margin-left:6px;font-family:ui-monospace, monospace">`);
var _tmpl$38 = /* @__PURE__ */ (0, import_web.template)(`<div>No MCP servers found.`);
var _tmpl$39 = /* @__PURE__ */ (0, import_web.template)(`<label style="display:flex;gap:8px;align-items:center;padding:4px 0;cursor:pointer"><input type=checkbox><span style=font-size:13px><strong></strong><span style="opacity:0.55;font-size:11px;margin-left:6px;font-family:ui-monospace, monospace"></span><span style=opacity:0.6;font-size:11px;margin-left:6px>`);
var _tmpl$40 = /* @__PURE__ */ (0, import_web.template)(`<div>No installed plugins found.`);
var _tmpl$41 = /* @__PURE__ */ (0, import_web.template)(`<label style="display:flex;gap:8px;align-items:center;padding:4px 0;cursor:pointer"><input type=checkbox><span style="font-size:13px;font-family:ui-monospace, monospace"></span><span style=opacity:0.6;font-size:11px>`);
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
  ctx.dialogs.open((dialog) => (0, import_web10.createComponent)(Manager, {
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
  const [configScopes, setConfigScopes] = (0, import_solid_js.createSignal)({});
  const [configSources, setConfigSources] = (0, import_solid_js.createSignal)(void 0);
  const [configWarnings, setConfigWarnings] = (0, import_solid_js.createSignal)([]);
  const [configOverrides, setConfigOverrides] = (0, import_solid_js.createSignal)([]);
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
      setConfigScopes(nextConfig?.scopes && typeof nextConfig.scopes === "object" ? nextConfig.scopes : {});
      setConfigSources(nextConfig?.sources);
      setConfigWarnings(Array.isArray(nextConfig?.warnings) ? nextConfig.warnings.map(String) : []);
      setConfigOverrides(Array.isArray(nextConfig?.overrides) ? nextConfig.overrides.map(String) : []);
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
  const sharedSource = () => {
    const sources = configSources();
    return sources?.global?.exists ? sources.global : null;
  };
  const agentScope = (agent) => configScopes()[String(agent?.id ?? "")] === "global" ? "global" : "project";
  const agentOverride = (agent) => configOverrides().includes(String(agent?.id ?? ""));
  const modelListReady = () => models().length > 0;
  const modelAvailable = (agent) => {
    const model = agent?.model;
    if (!model || !model.providerID || !model.modelID || !modelListReady()) return true;
    return models().some((entry) => entry.providerID === model.providerID && entry.modelID === model.modelID);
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
    const shared = agentScope(agent) === "global";
    const confirmed = await ctx.dialogs.confirm({
      title: shared ? "Delete shared subagent" : "Delete subagent",
      description: shared ? `"${agent.name}" is defined in the shared config and is used by every project. Delete it there? This cannot be undone.` : `Delete "${agent.name}"? This cannot be undone.`,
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
      const deletedCount = Array.isArray(result?.deletedSessions) ? result.deletedSessions.length : 0;
      toast("Subagent deleted", deletedCount > 0 ? `${agent.name} \xB7 ${deletedCount} session(s) deleted` : agent.name, "success");
      await refresh();
      return true;
    } catch (cause) {
      toast("Could not delete subagent", message(cause), "error");
      return false;
    }
  };
  const openForm = (agent) => {
    ctx.dialogs.open((dialog) => (0, import_web10.createComponent)(AgentForm, {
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
  const reloadConfig = async () => {
    try {
      const result = await rpc().configReload({});
      if (!result?.ok) return toast("Could not reload config", result?.error, "error");
      if (typeof result?.path === "string") setConfigPath(result.path);
      toast("Config reloaded", result?.path ?? "", "success");
      await refresh();
    } catch (cause) {
      toast("Could not reload config", message(cause), "error");
    }
  };
  const copyText = async (text) => {
    const fallbackCopy = () => {
      const doc = globalThis.document;
      if (!doc?.createElement) throw new Error("clipboard unavailable");
      const area = doc.createElement("textarea");
      area.value = text;
      area.style.position = "absolute";
      area.style.left = "-9999px";
      doc.body.appendChild(area);
      area.select();
      const ok = doc.execCommand?.("copy");
      doc.body.removeChild(area);
      if (!ok) throw new Error("copy unavailable");
    };
    try {
      const nav = globalThis.navigator;
      if (nav?.clipboard?.writeText) {
        try {
          await nav.clipboard.writeText(text);
        } catch {
          fallbackCopy();
        }
      } else {
        fallbackCopy();
      }
      toast("Copied", text, "success");
    } catch {
      toast("Could not copy", text, "error");
    }
  };
  const setRunTimeout = async (value) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return;
    try {
      const result = await rpc().routingSet({
        runTimeoutMs: parsed
      });
      if (!result?.ok) return toast("Could not update routing", result?.error, "error");
      await refresh();
    } catch (cause) {
      toast("Could not update routing", message(cause), "error");
    }
  };
  const setRetryTransient = async (enabled) => {
    try {
      const result = await rpc().routingSet({
        retryTransient: enabled
      });
      if (!result?.ok) return toast("Could not update routing", result?.error, "error");
      await refresh();
    } catch (cause) {
      toast("Could not update routing", message(cause), "error");
    }
  };
  const setKeepSessions = async (enabled) => {
    try {
      const result = await rpc().routingSet({
        keepSessions: enabled
      });
      if (!result?.ok) return toast("Could not update routing", result?.error, "error");
      if (!enabled) toast("Finished sessions deleted", "Existing finished sessions were removed.", "success");
      await refresh();
    } catch (cause) {
      toast("Could not update routing", message(cause), "error");
    }
  };
  const openRunSession = (run) => {
    const sessionID = run.sessionID ? String(run.sessionID) : "";
    if (!sessionID) return;
    try {
      const tabs = ctx.tabs;
      if (!tabs?.open) throw new Error("Session tabs are unavailable in this host.");
      const listed = ctx.sessions?.list?.() ?? [];
      const match = listed.find((entry) => entry?.id === sessionID);
      let serverID = typeof match?.server === "string" ? match.server : match?.server?.id;
      if (!serverID) {
        const servers = ctx.servers;
        const ids = servers?.list?.() ?? [];
        for (const id of ids) {
          if (servers?.get?.(id)?.builtin) {
            serverID = id;
            break;
          }
        }
        serverID ??= ids[0];
      }
      if (!serverID) {
        toast("Could not open session", "No server is available for this session.", "error");
        return;
      }
      tabs.open({
        server: serverID,
        id: sessionID
      }, {
        focus: true
      });
      props.dialog.close();
    } catch (cause) {
      toast("Could not open session", message(cause), "error");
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
      description: "Remove finished runs and delete their sessions? Running tasks will stay.",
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
  const timeoutOptions = () => {
    const known = [{
      value: "0",
      label: "Off"
    }, {
      value: "120000",
      label: "2 minutes"
    }, {
      value: "300000",
      label: "5 minutes"
    }, {
      value: "600000",
      label: "10 minutes"
    }, {
      value: "1200000",
      label: "20 minutes"
    }, {
      value: "1800000",
      label: "30 minutes"
    }, {
      value: "3600000",
      label: "1 hour"
    }, {
      value: "7200000",
      label: "2 hours"
    }];
    const current = Number(routing().runTimeoutMs ?? 18e5);
    if (!known.some((option) => option.value === String(current))) {
      known.push({
        value: String(current),
        label: current % 6e4 === 0 ? `${current / 6e4} minutes (custom)` : `${Math.round(current / 1e3)} seconds (custom)`
      });
    }
    return known;
  };
  return (0, import_web10.createComponent)(ctx.ui.Dialog, {
    title: "Subagents",
    description: "Create helpers, pick where they run, and see what they are doing.",
    size: "x-large",
    get footer() {
      return (0, import_web10.createComponent)(ctx.ui.Button, {
        variant: "neutral",
        get onClick() {
          return props.dialog.close;
        },
        children: "Close"
      });
    },
    get children() {
      var _el$ = _tmpl$8(), _el$12 = _el$.firstChild, _el$13 = _el$12.firstChild, _el$14 = _el$13.firstChild, _el$15 = _el$13.nextSibling, _el$16 = _el$15.firstChild, _el$17 = _el$15.nextSibling, _el$18 = _el$17.firstChild, _el$19 = _el$17.nextSibling, _el$20 = _el$19.firstChild, _el$28 = _el$12.nextSibling, _el$29 = _el$28.firstChild, _el$30 = _el$29.nextSibling, _el$32 = _el$28.nextSibling, _el$33 = _el$32.firstChild, _el$34 = _el$33.nextSibling, _el$35 = _el$34.nextSibling, _el$36 = _el$35.nextSibling, _el$37 = _el$36.firstChild, _el$38 = _el$37.firstChild, _el$39 = _el$37.nextSibling, _el$40 = _el$39.firstChild, _el$41 = _el$39.nextSibling, _el$42 = _el$41.firstChild, _el$43 = _el$41.nextSibling, _el$44 = _el$43.firstChild, _el$45 = _el$43.nextSibling, _el$46 = _el$45.firstChild, _el$47 = _el$45.nextSibling, _el$48 = _el$47.firstChild, _el$49 = _el$47.nextSibling, _el$50 = _el$49.firstChild, _el$52 = _el$36.nextSibling, _el$53 = _el$32.nextSibling, _el$54 = _el$53.firstChild, _el$55 = _el$54.firstChild, _el$56 = _el$55.nextSibling, _el$57 = _el$56.firstChild, _el$58 = _el$56.nextSibling, _el$59 = _el$58.firstChild, _el$60 = _el$54.nextSibling;
      (0, import_web9.use)((el) => {
        rootEl = el;
      }, _el$);
      (0, import_web8.insert)(_el$, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return error();
        },
        get children() {
          var _el$2 = _tmpl$();
          (0, import_web8.insert)(_el$2, error);
          return _el$2;
        }
      }), _el$12);
      (0, import_web8.insert)(_el$, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return configPath();
        },
        get children() {
          return [(() => {
            var _el$3 = _tmpl$2(), _el$4 = _el$3.firstChild, _el$5 = _el$4.firstChild;
            (0, import_web8.insert)(_el$4, configPath, null);
            (0, import_web8.insert)(_el$3, (0, import_web10.createComponent)(ctx.ui.Button, {
              size: "small",
              onClick: () => void copyText(configPath()),
              children: "Copy path"
            }), null);
            (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$4, {
              ...labelStyle
            }, _$p));
            return _el$3;
          })(), (0, import_web10.createComponent)(import_solid_js.Show, {
            get when() {
              return sharedSource();
            },
            get children() {
              var _el$6 = _tmpl$3(), _el$7 = _el$6.firstChild, _el$0 = _el$7.nextSibling, _el$8 = _el$0.nextSibling, _el$1 = _el$8.nextSibling, _el$9 = _el$1.nextSibling;
              (0, import_web8.insert)(_el$6, () => String(sharedSource()?.path ?? ""), _el$0);
              (0, import_web8.insert)(_el$6, () => Number(sharedSource()?.agents ?? 0), _el$1);
              (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$6, {
                ...labelStyle
              }, _$p));
              return _el$6;
            }
          }), (0, import_web10.createComponent)(import_solid_js.Show, {
            get when() {
              return configWarnings().length > 0;
            },
            get children() {
              var _el$10 = _tmpl$4(), _el$11 = _el$10.firstChild;
              (0, import_web8.insert)(_el$10, () => configWarnings().join(" \xB7 "), null);
              return _el$10;
            }
          })];
        }
      }), _el$12);
      (0, import_web8.insert)(_el$12, (0, import_web10.createComponent)(ctx.ui.Button, {
        variant: "contrast",
        icon: "plus",
        onClick: () => openForm(null),
        children: "Add subagent"
      }), _el$13);
      (0, import_web8.insert)(_el$12, (0, import_web10.createComponent)(ctx.ui.Button, {
        icon: "refresh",
        onClick: () => void refresh(),
        children: "Refresh"
      }), _el$13);
      (0, import_web8.insert)(_el$12, (0, import_web10.createComponent)(ctx.ui.Button, {
        onClick: () => void reloadConfig(),
        children: "Reload config"
      }), _el$13);
      (0, import_web8.insert)(_el$13, () => agents().length, _el$14);
      (0, import_web8.insert)(_el$15, () => enabledAgents().length, _el$16);
      (0, import_web8.insert)(_el$17, runningCount, _el$18);
      (0, import_web8.insert)(_el$19, queuedCount, _el$20);
      (0, import_web8.insert)(_el$, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return runningCount() > 0 || queuedCount() > 0;
        },
        get children() {
          var _el$21 = _tmpl$5(), _el$22 = _el$21.firstChild, _el$23 = _el$22.nextSibling, _el$24 = _el$23.firstChild, _el$26 = _el$24.nextSibling, _el$25 = _el$26.nextSibling, _el$27 = _el$23.nextSibling;
          (0, import_web8.insert)(_el$23, runningCount, _el$24);
          (0, import_web8.insert)(_el$23, queuedCount, _el$26);
          (0, import_web8.insert)(_el$27, (0, import_web10.createComponent)(import_solid_js.For, {
            get each() {
              return runs().filter((run) => run.state === "running" || run.state === "queued");
            },
            children: (run) => (() => {
              var _el$62 = _tmpl$1(), _el$63 = _el$62.firstChild, _el$64 = _el$63.nextSibling, _el$65 = _el$64.firstChild, _el$66 = _el$65.firstChild, _el$67 = _el$66.nextSibling, _el$68 = _el$67.nextSibling, _el$69 = _el$68.nextSibling, _el$74 = _el$65.nextSibling, _el$76 = _el$64.nextSibling;
              _el$62.$$click = () => openRunSession(run);
              (0, import_web8.insert)(_el$66, () => run.agentName);
              (0, import_web8.insert)(_el$67, () => stateLabel(String(run.state ?? "")));
              (0, import_web8.insert)(_el$68, () => modelLabel(run.actualModel ?? run.model));
              (0, import_web8.insert)(_el$69, () => runTiming(run));
              (0, import_web8.insert)(_el$65, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return (0, import_web5.memo)(() => run.state === "queued")() && queuePosition(run.runID) > 0;
                },
                get children() {
                  var _el$70 = _tmpl$9(), _el$71 = _el$70.firstChild, _el$73 = _el$71.nextSibling, _el$72 = _el$73.nextSibling;
                  (0, import_web8.insert)(_el$70, () => queuePosition(run.runID), _el$73);
                  return _el$70;
                }
              }), null);
              (0, import_web8.insert)(_el$74, () => run.task);
              (0, import_web8.insert)(_el$64, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return run.state === "running";
                },
                get children() {
                  var _el$75 = _tmpl$0();
                  (0, import_web8.insert)(_el$75, (() => {
                    var _c$ = (0, import_web5.memo)(() => !!run.activity);
                    return () => _c$() ? `Now: ${run.activity}` : run.phase ?? "Working\u2026";
                  })());
                  return _el$75;
                }
              }), null);
              (0, import_web8.insert)(_el$76, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return run.sessionID;
                },
                get children() {
                  return (0, import_web10.createComponent)(ctx.ui.Button, {
                    size: "small",
                    variant: "contrast",
                    onClick: () => openRunSession(run),
                    children: "Open"
                  });
                }
              }), null);
              (0, import_web8.insert)(_el$76, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return run.state === "queued" || run.state === "running";
                },
                get children() {
                  return (0, import_web10.createComponent)(ctx.ui.Button, {
                    size: "small",
                    variant: "danger",
                    onClick: (e) => {
                      e?.stopPropagation?.();
                      void cancel(run);
                    },
                    children: "Cancel"
                  });
                }
              }), null);
              (0, import_web7.effect)((_p$) => {
                var _v$26 = run.sessionID ? `Open session ${run.sessionID}` : void 0, _v$27 = run.sessionID ? "pointer" : "default", _v$28 = run.state === "running" ? "var(--accent, #888)" : "rgba(128,128,128,0.55)", _v$29 = {
                  ...badgeStyle,
                  ...stateColors(String(run.state ?? ""))
                };
                _v$26 !== _p$.e && (0, import_web4.setAttribute)(_el$62, "title", _p$.e = _v$26);
                _v$27 !== _p$.t && (0, import_web3.setStyleProperty)(_el$62, "cursor", _p$.t = _v$27);
                _v$28 !== _p$.a && (0, import_web3.setStyleProperty)(_el$63, "background", _p$.a = _v$28);
                _p$.o = (0, import_web6.style)(_el$67, _v$29, _p$.o);
                return _p$;
              }, {
                e: void 0,
                t: void 0,
                a: void 0,
                o: void 0
              });
              return _el$62;
            })()
          }));
          (0, import_web7.effect)((_p$) => {
            var _v$ = sectionStyle, _v$2 = headingStyle, _v$3 = labelStyle;
            _p$.e = (0, import_web6.style)(_el$21, _v$, _p$.e);
            _p$.t = (0, import_web6.style)(_el$22, _v$2, _p$.t);
            _p$.a = (0, import_web6.style)(_el$23, _v$3, _p$.a);
            return _p$;
          }, {
            e: void 0,
            t: void 0,
            a: void 0
          });
          return _el$21;
        }
      }), _el$28);
      (0, import_web8.insert)(_el$28, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return agents().length > 0;
        },
        get fallback() {
          return _tmpl$10();
        },
        get children() {
          var _el$31 = _tmpl$6();
          (0, import_web8.insert)(_el$31, (0, import_web10.createComponent)(import_solid_js.For, {
            get each() {
              return agents();
            },
            children: (agent) => (() => {
              var _el$78 = _tmpl$15(), _el$79 = _el$78.firstChild, _el$80 = _el$79.nextSibling, _el$81 = _el$80.firstChild, _el$82 = _el$81.firstChild, _el$83 = _el$82.nextSibling, _el$84 = _el$83.nextSibling, _el$87 = _el$81.nextSibling, _el$88 = _el$87.firstChild, _el$89 = _el$88.nextSibling, _el$90 = _el$89.nextSibling, _el$91 = _el$90.firstChild, _el$95 = _el$80.nextSibling;
              (0, import_web8.insert)(_el$79, (0, import_web10.createComponent)(ctx.ui.Switch, {
                get label() {
                  return `Enable ${agent.name}`;
                },
                hideLabel: true,
                get checked() {
                  return Boolean(agent.enabled);
                },
                onChange: (checked) => void toggle(agent, checked)
              }));
              (0, import_web8.insert)(_el$82, () => agent.name);
              (0, import_web8.insert)(_el$83, () => agent.role);
              (0, import_web8.insert)(_el$84, () => agent.enabled ? "Enabled" : "Off");
              (0, import_web8.insert)(_el$81, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return configSources()?.global?.exists;
                },
                get children() {
                  var _el$85 = _tmpl$11();
                  (0, import_web8.insert)(_el$85, (() => {
                    var _c$2 = (0, import_web5.memo)(() => agentScope(agent) === "global");
                    return () => _c$2() ? "Shared" : agentOverride(agent) ? "Project override" : "Project";
                  })());
                  (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$85, badgeStyle, _$p));
                  return _el$85;
                }
              }), null);
              (0, import_web8.insert)(_el$81, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return !modelAvailable(agent);
                },
                get children() {
                  var _el$86 = _tmpl$12();
                  (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$86, {
                    ...badgeStyle,
                    ...stateColors("failed")
                  }, _$p));
                  return _el$86;
                }
              }), null);
              (0, import_web8.insert)(_el$89, () => modelLabel(agent.model));
              (0, import_web8.insert)(_el$90, () => agent.id, null);
              (0, import_web8.insert)(_el$80, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return agent.description;
                },
                get children() {
                  var _el$92 = _tmpl$13();
                  (0, import_web8.insert)(_el$92, () => agent.description);
                  return _el$92;
                }
              }), null);
              (0, import_web8.insert)(_el$80, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return (agent.capabilities?.deniedSkills?.length ?? 0) + (agent.capabilities?.deniedMcp?.length ?? 0) + (agent.capabilities?.deniedPlugins?.length ?? 0) > 0;
                },
                get children() {
                  var _el$93 = _tmpl$14(), _el$94 = _el$93.firstChild;
                  (0, import_web8.insert)(_el$93, (() => {
                    var _c$3 = (0, import_web5.memo)(() => (agent.capabilities?.deniedSkills?.length ?? 0) > 0);
                    return () => _c$3() ? ` ${(agent.capabilities.deniedSkills ?? []).join(", ")} (skills)` : "";
                  })(), null);
                  (0, import_web8.insert)(_el$93, (() => {
                    var _c$4 = (0, import_web5.memo)(() => (agent.capabilities?.deniedMcp?.length ?? 0) > 0);
                    return () => _c$4() ? ` ${(agent.capabilities.deniedMcp ?? []).join(", ")} (MCP)` : "";
                  })(), null);
                  (0, import_web8.insert)(_el$93, (() => {
                    var _c$5 = (0, import_web5.memo)(() => (agent.capabilities?.deniedPlugins?.length ?? 0) > 0);
                    return () => _c$5() ? ` ${(agent.capabilities.deniedPlugins ?? []).join(", ")} (plugins)` : "";
                  })(), null);
                  return _el$93;
                }
              }), null);
              (0, import_web8.insert)(_el$80, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return lastModelFailure(agent.id);
                },
                children: (run) => {
                  const suggested = suggestFreeModel(agent.model ?? {});
                  return (() => {
                    var _el$96 = _tmpl$16(), _el$97 = _el$96.firstChild, _el$98 = _el$97.firstChild, _el$100 = _el$98.nextSibling, _el$99 = _el$100.nextSibling, _el$101 = _el$97.nextSibling;
                    (0, import_web8.insert)(_el$97, () => failureLabel(run().failureKind) || run().failureKind, _el$100);
                    (0, import_web8.insert)(_el$97, () => (run().error || "run failed").slice(0, 140), null);
                    (0, import_web8.insert)(_el$101, (0, import_web10.createComponent)(import_solid_js.Show, {
                      when: suggested,
                      get fallback() {
                        return _tmpl$17();
                      },
                      children: (m) => [(() => {
                        var _el$103 = _tmpl$18(), _el$104 = _el$103.firstChild, _el$107 = _el$104.nextSibling, _el$105 = _el$107.nextSibling, _el$108 = _el$105.nextSibling, _el$106 = _el$108.nextSibling;
                        (0, import_web8.insert)(_el$103, () => m().providerID, _el$107);
                        (0, import_web8.insert)(_el$103, () => m().modelID, _el$108);
                        return _el$103;
                      })(), (0, import_web10.createComponent)(ctx.ui.Button, {
                        size: "small",
                        variant: "contrast",
                        onClick: () => void switchAgentModel(agent, m()),
                        children: "Switch"
                      })]
                    }), null);
                    (0, import_web8.insert)(_el$101, (0, import_web10.createComponent)(ctx.ui.Button, {
                      size: "small",
                      onClick: () => openForm(agent),
                      children: "Edit"
                    }), null);
                    return _el$96;
                  })();
                }
              }), null);
              (0, import_web8.insert)(_el$95, (0, import_web10.createComponent)(ctx.ui.Button, {
                size: "small",
                onClick: () => openForm(agent),
                children: "Edit"
              }), null);
              (0, import_web8.insert)(_el$95, (0, import_web10.createComponent)(ctx.ui.Button, {
                size: "small",
                variant: "danger",
                onClick: () => void deleteAgent(agent),
                children: "Delete"
              }), null);
              (0, import_web7.effect)((_p$) => {
                var _v$30 = {
                  ...rowStyle,
                  opacity: agent.enabled ? 1 : 0.62
                }, _v$31 = badgeStyle, _v$32 = {
                  ...badgeStyle,
                  ...agent.enabled ? stateColors("completed") : stateColors("failed")
                };
                _p$.e = (0, import_web6.style)(_el$78, _v$30, _p$.e);
                _p$.t = (0, import_web6.style)(_el$83, _v$31, _p$.t);
                _p$.a = (0, import_web6.style)(_el$84, _v$32, _p$.a);
                return _p$;
              }, {
                e: void 0,
                t: void 0,
                a: void 0
              });
              return _el$78;
            })()
          }));
          return _el$31;
        }
      }), null);
      (0, import_web8.insert)(_el$37, (0, import_web10.createComponent)(ctx.ui.Select, {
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
      (0, import_web8.insert)(_el$39, (0, import_web10.createComponent)(ctx.ui.Select, {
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
      (0, import_web8.insert)(_el$41, (0, import_web10.createComponent)(ctx.ui.Select, {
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
      (0, import_web8.insert)(_el$43, (0, import_web10.createComponent)(ctx.ui.Select, {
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
      (0, import_web8.insert)(_el$45, (0, import_web10.createComponent)(ctx.ui.Select, {
        label: "Run timeout",
        get value() {
          return String(routing().runTimeoutMs ?? 18e5);
        },
        get options() {
          return timeoutOptions();
        },
        onChange: (value) => void setRunTimeout(value)
      }), null);
      (0, import_web8.insert)(_el$47, (0, import_web10.createComponent)(ctx.ui.Switch, {
        label: "Retry once on quota/unavailable",
        get checked() {
          return Boolean(routing().retryTransient);
        },
        onChange: (checked) => void setRetryTransient(checked)
      }), null);
      (0, import_web8.insert)(_el$49, (0, import_web10.createComponent)(ctx.ui.Switch, {
        label: "Keep finished sessions",
        get checked() {
          return routing().keepSessions !== false;
        },
        onChange: (checked) => void setKeepSessions(checked)
      }), null);
      (0, import_web8.insert)(_el$32, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return (0, import_web5.memo)(() => sessionReuseValue(routing()) === "off")() && routing().keepSessions !== false;
        },
        get children() {
          var _el$51 = _tmpl$7();
          (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$51, {
            ...labelStyle
          }, _$p));
          return _el$51;
        }
      }), _el$52);
      (0, import_web8.insert)(_el$56, runningCount, _el$57);
      (0, import_web8.insert)(_el$58, queuedCount, _el$59);
      (0, import_web8.insert)(_el$54, (0, import_web10.createComponent)(ctx.ui.Button, {
        size: "small",
        onClick: () => void clearRuns(),
        children: "Clear finished runs"
      }), null);
      (0, import_web8.insert)(_el$53, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return runs().length > 0;
        },
        get fallback() {
          return _tmpl$19();
        },
        get children() {
          var _el$61 = _tmpl$6();
          (0, import_web8.insert)(_el$61, (0, import_web10.createComponent)(import_solid_js.For, {
            get each() {
              return runs().slice(-12).reverse();
            },
            children: (run) => (() => {
              var _el$110 = _tmpl$24(), _el$111 = _el$110.firstChild, _el$112 = _el$111.firstChild, _el$113 = _el$112.firstChild, _el$114 = _el$113.nextSibling, _el$117 = _el$114.nextSibling, _el$120 = _el$112.nextSibling, _el$121 = _el$120.firstChild, _el$124 = _el$120.nextSibling, _el$125 = _el$124.nextSibling, _el$127 = _el$111.nextSibling;
              _el$110.$$click = () => openRunSession(run);
              (0, import_web8.insert)(_el$113, () => run.agentName);
              (0, import_web8.insert)(_el$114, () => stateLabel(String(run.state ?? "")));
              (0, import_web8.insert)(_el$112, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return (run.attempt ?? 1) > 1;
                },
                get children() {
                  var _el$115 = _tmpl$20(), _el$116 = _el$115.firstChild;
                  (0, import_web8.insert)(_el$115, () => run.attempt, null);
                  (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$115, {
                    ...badgeStyle,
                    ...stateColors("queued")
                  }, _$p));
                  return _el$115;
                }
              }), _el$117);
              (0, import_web8.insert)(_el$117, () => runTiming(run));
              (0, import_web8.insert)(_el$112, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return run.state === "queued";
                },
                get children() {
                  var _el$118 = _tmpl$21(), _el$119 = _el$118.firstChild;
                  (0, import_web8.insert)(_el$118, () => queuePosition(run.runID), null);
                  return _el$118;
                }
              }), null);
              (0, import_web8.insert)(_el$120, () => modelLabel(run.actualModel ?? run.model), null);
              (0, import_web8.insert)(_el$120, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return (0, import_web5.memo)(() => !!(run.model && run.actualModel))() && !sameJson(run.model, run.actualModel);
                },
                get children() {
                  var _el$122 = _tmpl$22(), _el$123 = _el$122.firstChild;
                  (0, import_web8.insert)(_el$122, () => modelLabel(run.model), null);
                  return _el$122;
                }
              }), null);
              (0, import_web8.insert)(_el$124, () => run.task);
              (0, import_web8.insert)(_el$125, (() => {
                var _c$6 = (0, import_web5.memo)(() => !!run.error);
                return () => _c$6() ? `Problem${failureLabel(run.failureKind) ? ` (${failureLabel(run.failureKind)})` : ""}: ${run.error}` : (0, import_web5.memo)(() => run.state === "running")() ? (0, import_web5.memo)(() => !!run.activity)() ? `Now: ${run.activity}` : (0, import_web5.memo)(() => !!run.summary)() ? `Working: ${run.summary}` : run.phase ?? "Working..." : (0, import_web5.memo)(() => run.state === "queued")() ? "Waiting in queue" : run.summary || "Finished";
              })());
              (0, import_web8.insert)(_el$111, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return run.sessionID || run.groupID;
                },
                get children() {
                  var _el$126 = _tmpl$23();
                  (0, import_web8.insert)(_el$126, (() => {
                    var _c$7 = (0, import_web5.memo)(() => !!run.sessionID);
                    return () => _c$7() ? `Session ${String(run.sessionID).slice(0, 22)}\u2026` : "";
                  })(), null);
                  (0, import_web8.insert)(_el$126, (() => {
                    var _c$8 = (0, import_web5.memo)(() => !!run.groupID);
                    return () => _c$8() ? ` \xB7 Team ${run.groupID}` : "";
                  })(), null);
                  return _el$126;
                }
              }), null);
              (0, import_web8.insert)(_el$127, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return run.sessionID;
                },
                get children() {
                  return (0, import_web10.createComponent)(ctx.ui.Button, {
                    size: "small",
                    variant: "contrast",
                    onClick: () => openRunSession(run),
                    children: "Open"
                  });
                }
              }), null);
              (0, import_web8.insert)(_el$127, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return run.state === "queued" || run.state === "running";
                },
                get children() {
                  return (0, import_web10.createComponent)(ctx.ui.Button, {
                    size: "small",
                    variant: "danger",
                    onClick: (e) => {
                      e?.stopPropagation?.();
                      void cancel(run);
                    },
                    children: "Cancel"
                  });
                }
              }), null);
              (0, import_web7.effect)((_p$) => {
                var _v$33 = {
                  ...rowStyle,
                  cursor: run.sessionID ? "pointer" : "default"
                }, _v$34 = run.sessionID ? `Open session ${run.sessionID}` : void 0, _v$35 = {
                  ...badgeStyle,
                  ...stateColors(String(run.state ?? ""))
                };
                _p$.e = (0, import_web6.style)(_el$110, _v$33, _p$.e);
                _v$34 !== _p$.t && (0, import_web4.setAttribute)(_el$110, "title", _p$.t = _v$34);
                _p$.a = (0, import_web6.style)(_el$114, _v$35, _p$.a);
                return _p$;
              }, {
                e: void 0,
                t: void 0,
                a: void 0
              });
              return _el$110;
            })()
          }));
          return _el$61;
        }
      }), null);
      (0, import_web7.effect)((_p$) => {
        var _v$4 = badgeStyle, _v$5 = badgeStyle, _v$6 = {
          ...badgeStyle,
          ...stateColors("running")
        }, _v$7 = {
          ...badgeStyle,
          ...stateColors("queued")
        }, _v$8 = sectionStyle, _v$9 = headingStyle, _v$0 = labelStyle, _v$1 = sectionStyle, _v$10 = headingStyle, _v$11 = labelStyle, _v$12 = {
          ...labelStyle
        }, _v$13 = {
          ...labelStyle
        }, _v$14 = {
          ...labelStyle
        }, _v$15 = {
          ...labelStyle
        }, _v$16 = {
          ...labelStyle
        }, _v$17 = {
          ...labelStyle
        }, _v$18 = {
          ...labelStyle
        }, _v$19 = {
          ...labelStyle
        }, _v$20 = {
          ...labelStyle
        }, _v$21 = sectionStyle, _v$22 = headingStyle, _v$23 = {
          ...badgeStyle,
          ...stateColors("running")
        }, _v$24 = {
          ...badgeStyle,
          ...stateColors("queued")
        }, _v$25 = labelStyle;
        _p$.e = (0, import_web6.style)(_el$13, _v$4, _p$.e);
        _p$.t = (0, import_web6.style)(_el$15, _v$5, _p$.t);
        _p$.a = (0, import_web6.style)(_el$17, _v$6, _p$.a);
        _p$.o = (0, import_web6.style)(_el$19, _v$7, _p$.o);
        _p$.i = (0, import_web6.style)(_el$28, _v$8, _p$.i);
        _p$.n = (0, import_web6.style)(_el$29, _v$9, _p$.n);
        _p$.s = (0, import_web6.style)(_el$30, _v$0, _p$.s);
        _p$.h = (0, import_web6.style)(_el$32, _v$1, _p$.h);
        _p$.r = (0, import_web6.style)(_el$33, _v$10, _p$.r);
        _p$.d = (0, import_web6.style)(_el$34, _v$11, _p$.d);
        _p$.l = (0, import_web6.style)(_el$35, _v$12, _p$.l);
        _p$.u = (0, import_web6.style)(_el$38, _v$13, _p$.u);
        _p$.c = (0, import_web6.style)(_el$40, _v$14, _p$.c);
        _p$.w = (0, import_web6.style)(_el$42, _v$15, _p$.w);
        _p$.m = (0, import_web6.style)(_el$44, _v$16, _p$.m);
        _p$.f = (0, import_web6.style)(_el$46, _v$17, _p$.f);
        _p$.y = (0, import_web6.style)(_el$48, _v$18, _p$.y);
        _p$.g = (0, import_web6.style)(_el$50, _v$19, _p$.g);
        _p$.p = (0, import_web6.style)(_el$52, _v$20, _p$.p);
        _p$.b = (0, import_web6.style)(_el$53, _v$21, _p$.b);
        _p$.T = (0, import_web6.style)(_el$55, _v$22, _p$.T);
        _p$.A = (0, import_web6.style)(_el$56, _v$23, _p$.A);
        _p$.O = (0, import_web6.style)(_el$58, _v$24, _p$.O);
        _p$.I = (0, import_web6.style)(_el$60, _v$25, _p$.I);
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
        y: void 0,
        g: void 0,
        p: void 0,
        b: void 0,
        T: void 0,
        A: void 0,
        O: void 0,
        I: void 0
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
  const [saving, setSaving] = (0, import_solid_js.createSignal)(false);
  const [error, setError] = (0, import_solid_js.createSignal)("");
  const [models, setModels] = (0, import_solid_js.createSignal)([]);
  const [modelsError, setModelsError] = (0, import_solid_js.createSignal)("");
  const [modelQuery, setModelQuery] = (0, import_solid_js.createSignal)("");
  const [modelPick, setModelPick] = (0, import_solid_js.createSignal)(existing?.model?.providerID && existing?.model?.modelID ? `${existing.model.providerID}/${existing.model.modelID}` : "");
  const [deniedSkills, setDeniedSkills] = (0, import_solid_js.createSignal)([...existing?.capabilities?.deniedSkills ?? []]);
  const [deniedMcp, setDeniedMcp] = (0, import_solid_js.createSignal)([...existing?.capabilities?.deniedMcp ?? []]);
  const [deniedPlugins, setDeniedPlugins] = (0, import_solid_js.createSignal)([...existing?.capabilities?.deniedPlugins ?? []]);
  const initialSnapshot = JSON.stringify({
    name: name(),
    description: description(),
    role: role(),
    instructions: instructions(),
    providerID: providerID(),
    modelID: modelID(),
    variant: variant(),
    deniedSkills: [...deniedSkills()].sort(),
    deniedMcp: [...deniedMcp()].sort(),
    deniedPlugins: [...deniedPlugins()].sort()
  });
  const isDirty = () => JSON.stringify({
    name: name(),
    description: description(),
    role: role(),
    instructions: instructions(),
    providerID: providerID(),
    modelID: modelID(),
    variant: variant(),
    deniedSkills: [...deniedSkills()].sort(),
    deniedMcp: [...deniedMcp()].sort(),
    deniedPlugins: [...deniedPlugins()].sort()
  }) !== initialSnapshot;
  const guardedClose = async () => {
    if (!isDirty()) {
      props.dialog.close();
      return;
    }
    const confirmed = await ctx.dialogs.confirm({
      title: "Discard changes?",
      description: "This subagent has unsaved changes. Discard them and close?",
      confirm: "Discard",
      danger: true
    });
    if (confirmed) props.dialog.close();
  };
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
    } catch (e) {
      setCatalogError(message(e));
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
  const applyPreset = async () => {
    const preset = ROLE_PRESETS[role()];
    if (!preset) return;
    const hasContent = description().trim() !== "" || instructions().trim() !== "";
    const differs = description() !== preset.description || instructions() !== preset.instructions;
    if (hasContent && differs) {
      const confirmed = await ctx.dialogs.confirm({
        title: "Apply role preset?",
        description: "This replaces the current description and rules with the role preset.",
        confirm: "Apply preset"
      });
      if (!confirmed) return;
    }
    setDescription(preset.description);
    setInstructions(preset.instructions);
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
    const trimmedProvider = providerID().trim();
    const trimmedModel = modelID().trim();
    if (trimmedProvider && !trimmedModel || !trimmedProvider && trimmedModel) {
      return setError("Enter both Provider ID and Model ID, or clear both to inherit the session model.");
    }
    const model = trimmedProvider && trimmedModel ? {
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
    var _el$128 = _tmpl$25(), _el$129 = _el$128.firstChild, _el$130 = _el$129.nextSibling, _el$131 = _el$130.nextSibling;
    (0, import_web8.insert)(_el$129, title);
    (0, import_web8.insert)(_el$130, hint);
    (0, import_web8.insert)(_el$131, children);
    (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$130, labelStyle, _$p));
    return _el$128;
  })();
  return (0, import_web10.createComponent)(ctx.ui.Dialog, {
    title: existing ? "Edit subagent" : "Add subagent",
    size: "large",
    get footer() {
      return (() => {
        var _el$181 = _tmpl$32(), _el$182 = _el$181.firstChild, _el$183 = _el$182.nextSibling;
        (0, import_web8.insert)(_el$182, (0, import_web10.createComponent)(import_solid_js.Show, {
          get when() {
            return Boolean(existing && props.onDelete);
          },
          get children() {
            return (0, import_web10.createComponent)(ctx.ui.Button, {
              variant: "danger",
              onClick: () => props.onDelete?.(),
              children: "Delete subagent"
            });
          }
        }));
        (0, import_web8.insert)(_el$183, (0, import_web10.createComponent)(ctx.ui.Button, {
          onClick: () => void guardedClose(),
          children: "Cancel"
        }), null);
        (0, import_web8.insert)(_el$183, (0, import_web10.createComponent)(ctx.ui.Button, {
          variant: "contrast",
          get busy() {
            return saving();
          },
          onClick: () => void save(),
          children: "Save"
        }), null);
        return _el$181;
      })();
    },
    get children() {
      var _el$132 = _tmpl$31(), _el$134 = _el$132.firstChild, _el$135 = _el$134.firstChild, _el$136 = _el$135.nextSibling, _el$137 = _el$136.firstChild, _el$138 = _el$137.firstChild, _el$139 = _el$137.nextSibling, _el$140 = _el$139.firstChild, _el$141 = _el$134.nextSibling, _el$142 = _el$141.firstChild, _el$144 = _el$142.nextSibling, _el$145 = _el$144.firstChild, _el$146 = _el$145.firstChild, _el$147 = _el$144.nextSibling, _el$148 = _el$147.nextSibling, _el$149 = _el$148.firstChild, _el$150 = _el$149.nextSibling, _el$151 = _el$141.nextSibling, _el$152 = _el$151.firstChild, _el$153 = _el$152.nextSibling, _el$154 = _el$153.nextSibling, _el$155 = _el$154.firstChild, _el$156 = _el$155.nextSibling, _el$157 = _el$156.firstChild, _el$158 = _el$156.nextSibling, _el$159 = _el$158.firstChild, _el$160 = _el$159.nextSibling, _el$161 = _el$160.nextSibling, _el$165 = _el$158.nextSibling, _el$166 = _el$165.firstChild, _el$167 = _el$166.nextSibling, _el$168 = _el$154.nextSibling, _el$169 = _el$168.firstChild, _el$170 = _el$169.nextSibling, _el$171 = _el$170.nextSibling, _el$172 = _el$171.firstChild, _el$173 = _el$172.nextSibling, _el$174 = _el$173.nextSibling, _el$175 = _el$151.nextSibling, _el$176 = _el$175.firstChild, _el$177 = _el$176.nextSibling, _el$178 = _el$177.nextSibling;
      (0, import_web8.insert)(_el$132, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return error();
        },
        get children() {
          var _el$133 = _tmpl$26();
          (0, import_web8.insert)(_el$133, error);
          return _el$133;
        }
      }), _el$134);
      (0, import_web8.insert)(_el$137, (0, import_web10.createComponent)(ctx.ui.TextInput, {
        label: "Name",
        get value() {
          return name();
        },
        onInput: setName,
        autofocus: true
      }), null);
      (0, import_web8.insert)(_el$139, (0, import_web10.createComponent)(ctx.ui.TextInput, {
        label: "Description",
        placeholder: "What this subagent is for (e.g. debug, design, docs)",
        get value() {
          return description();
        },
        onInput: setDescription
      }), null);
      (0, import_web8.insert)(_el$141, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return ROLE_PRESETS[role()]?.description;
        },
        get children() {
          var _el$143 = _tmpl$27();
          (0, import_web8.insert)(_el$143, () => ROLE_PRESETS[role()]?.description);
          (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$143, labelStyle, _$p));
          return _el$143;
        }
      }), _el$144);
      (0, import_web8.insert)(_el$145, (0, import_web10.createComponent)(ctx.ui.Select, {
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
      }), null);
      (0, import_web8.insert)(_el$144, (0, import_web10.createComponent)(ctx.ui.Button, {
        size: "small",
        onClick: () => void applyPreset(),
        children: "Apply role preset"
      }), null);
      _el$150.$$input = (event) => setInstructions(event.currentTarget.value);
      _el$155.$$input = (e) => setModelQuery(e.currentTarget.value);
      _el$156.addEventListener("change", (e) => pickModel(e.currentTarget.value));
      (0, import_web8.insert)(_el$156, (0, import_web10.createComponent)(import_solid_js.For, {
        get each() {
          return filteredModels();
        },
        children: (m) => {
          const val = `${m.providerID}/${m.modelID}`;
          const label = m.manual ? `${m.providerID} / ${m.modelID} (manual entry)` : `${m.providerID} / ${m.name}  (${m.modelID})`;
          return (() => {
            var _el$184 = _tmpl$33();
            _el$184.value = val;
            (0, import_web8.insert)(_el$184, label);
            return _el$184;
          })();
        }
      }), null);
      (0, import_web8.insert)(_el$160, () => modelValue() || "Session default (inherit)");
      (0, import_web8.insert)(_el$158, (() => {
        var _c$9 = (0, import_web5.memo)(() => !!selectedModelInfo()?.name);
        return () => _c$9() ? [" \xB7 ", (0, import_web5.memo)(() => selectedModelInfo().name)] : null;
      })(), _el$161);
      (0, import_web8.insert)(_el$158, (() => {
        var _c$0 = (0, import_web5.memo)(() => !!models().length);
        return () => _c$0() ? `${filteredModels().length}/${models().length} shown` : modelsError() ? "Model list unavailable" : "Loading models...";
      })(), null);
      (0, import_web8.insert)(_el$154, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return modelsError();
        },
        get children() {
          var _el$162 = _tmpl$28();
          (0, import_web8.insert)(_el$162, modelsError);
          return _el$162;
        }
      }), _el$165);
      (0, import_web8.insert)(_el$154, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return variantOptions().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$185 = _tmpl$34();
            (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$185, {
              ...labelStyle
            }, _$p));
            return _el$185;
          })();
        },
        get children() {
          var _el$163 = _tmpl$29(), _el$164 = _el$163.firstChild;
          (0, import_web8.insert)(_el$163, (0, import_web10.createComponent)(ctx.ui.Select, {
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
          }), null);
          (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$164, {
            ...labelStyle
          }, _$p));
          return _el$163;
        }
      }), _el$165);
      (0, import_web8.insert)(_el$167, () => modelLabel(modelValue() ? {
        providerID: providerID().trim(),
        modelID: modelID().trim(),
        ...variant().trim() ? {
          variant: variant().trim()
        } : {}
      } : null));
      (0, import_web8.insert)(_el$172, (0, import_web10.createComponent)(ctx.ui.TextInput, {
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
      (0, import_web8.insert)(_el$173, (0, import_web10.createComponent)(ctx.ui.TextInput, {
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
      (0, import_web8.insert)(_el$174, (0, import_web10.createComponent)(ctx.ui.TextInput, {
        label: "Variant",
        placeholder: "optional",
        get value() {
          return variant();
        },
        onInput: setVariant
      }));
      _el$178.$$input = (e) => setCapQuery(e.currentTarget.value);
      (0, import_web8.insert)(_el$175, (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return catalogError();
        },
        get children() {
          var _el$179 = _tmpl$30(), _el$180 = _el$179.firstChild;
          (0, import_web8.insert)(_el$179, catalogError, null);
          return _el$179;
        }
      }), null);
      (0, import_web8.insert)(_el$175, () => capabilityGroup("Skills", "Installed skills this subagent may load.", (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return filteredSkills().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$186 = _tmpl$35();
            (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$186, labelStyle, _$p));
            return _el$186;
          })();
        },
        get children() {
          return (0, import_web10.createComponent)(import_solid_js.For, {
            get each() {
              return filteredSkills();
            },
            children: (skill) => (() => {
              var _el$187 = _tmpl$37(), _el$188 = _el$187.firstChild, _el$189 = _el$188.nextSibling, _el$190 = _el$189.firstChild, _el$191 = _el$190.nextSibling;
              _el$188.addEventListener("change", (e) => toggleDenied(setDeniedSkills, deniedSkills, skill.id, e.currentTarget.checked));
              (0, import_web8.insert)(_el$190, () => skill.name || skill.id);
              (0, import_web8.insert)(_el$191, () => skill.id);
              (0, import_web8.insert)(_el$189, (0, import_web10.createComponent)(import_solid_js.Show, {
                get when() {
                  return skill.description;
                },
                get children() {
                  var _el$192 = _tmpl$36();
                  (0, import_web8.insert)(_el$192, () => String(skill.description).slice(0, 140));
                  return _el$192;
                }
              }), null);
              (0, import_web7.effect)(() => _el$188.checked = !deniedSkills().includes(skill.id));
              return _el$187;
            })()
          });
        }
      })), null);
      (0, import_web8.insert)(_el$175, () => capabilityGroup("MCP servers", "Installed MCP servers this subagent may use.", (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return filteredMcp().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$193 = _tmpl$38();
            (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$193, labelStyle, _$p));
            return _el$193;
          })();
        },
        get children() {
          return (0, import_web10.createComponent)(import_solid_js.For, {
            get each() {
              return filteredMcp();
            },
            children: (server) => (() => {
              var _el$194 = _tmpl$39(), _el$195 = _el$194.firstChild, _el$196 = _el$195.nextSibling, _el$197 = _el$196.firstChild, _el$198 = _el$197.nextSibling, _el$199 = _el$198.nextSibling;
              _el$195.addEventListener("change", (e) => toggleDenied(setDeniedMcp, deniedMcp, server.name, e.currentTarget.checked));
              (0, import_web8.insert)(_el$197, () => server.title || server.name);
              (0, import_web8.insert)(_el$198, () => server.name);
              (0, import_web8.insert)(_el$199, () => server.status);
              (0, import_web7.effect)(() => _el$195.checked = !deniedMcp().includes(server.name));
              return _el$194;
            })()
          });
        }
      })), null);
      (0, import_web8.insert)(_el$175, () => capabilityGroup("Plugins", "Installed (non-built-in) plugins this subagent may use.", (0, import_web10.createComponent)(import_solid_js.Show, {
        get when() {
          return filteredPlugins().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$200 = _tmpl$40();
            (0, import_web7.effect)((_$p) => (0, import_web6.style)(_el$200, labelStyle, _$p));
            return _el$200;
          })();
        },
        get children() {
          return (0, import_web10.createComponent)(import_solid_js.For, {
            get each() {
              return filteredPlugins();
            },
            children: (plugin) => (() => {
              var _el$201 = _tmpl$41(), _el$202 = _el$201.firstChild, _el$203 = _el$202.nextSibling, _el$204 = _el$203.nextSibling;
              _el$202.addEventListener("change", (e) => toggleDenied(setDeniedPlugins, deniedPlugins, plugin.id, e.currentTarget.checked));
              (0, import_web8.insert)(_el$203, () => plugin.id);
              (0, import_web8.insert)(_el$204, () => plugin.status);
              (0, import_web7.effect)(() => _el$202.checked = !deniedPlugins().includes(plugin.id));
              return _el$201;
            })()
          });
        }
      })), null);
      (0, import_web7.effect)((_p$) => {
        var _v$36 = headingStyle, _v$37 = {
          ...labelStyle
        }, _v$38 = {
          ...labelStyle
        }, _v$39 = headingStyle, _v$40 = {
          ...labelStyle
        }, _v$41 = {
          ...labelStyle
        }, _v$42 = headingStyle, _v$43 = capInputStyle, _v$44 = {
          ...labelStyle
        }, _v$45 = headingStyle, _v$46 = labelStyle, _v$47 = {
          ...capInputStyle
        };
        _p$.e = (0, import_web6.style)(_el$135, _v$36, _p$.e);
        _p$.t = (0, import_web6.style)(_el$138, _v$37, _p$.t);
        _p$.a = (0, import_web6.style)(_el$140, _v$38, _p$.a);
        _p$.o = (0, import_web6.style)(_el$142, _v$39, _p$.o);
        _p$.i = (0, import_web6.style)(_el$146, _v$40, _p$.i);
        _p$.n = (0, import_web6.style)(_el$147, _v$41, _p$.n);
        _p$.s = (0, import_web6.style)(_el$152, _v$42, _p$.s);
        _p$.h = (0, import_web6.style)(_el$155, _v$43, _p$.h);
        _p$.r = (0, import_web6.style)(_el$170, _v$44, _p$.r);
        _p$.d = (0, import_web6.style)(_el$176, _v$45, _p$.d);
        _p$.l = (0, import_web6.style)(_el$177, _v$46, _p$.l);
        _p$.u = (0, import_web6.style)(_el$178, _v$47, _p$.u);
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
        u: void 0
      });
      (0, import_web7.effect)(() => _el$150.value = instructions());
      (0, import_web7.effect)(() => _el$155.value = modelQuery());
      (0, import_web7.effect)(() => _el$156.value = modelPick());
      (0, import_web7.effect)(() => _el$178.value = capQuery());
      return _el$132;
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
(0, import_web2.delegateEvents)(["click", "input"]);
