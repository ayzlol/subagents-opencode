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

// src/.gui.build.js
var _tmpl$ = /* @__PURE__ */ import_web.template(`<div style="color:var(--danger, #d64545);font-size:13px;padding:8px 0">`);
var _tmpl$2 = /* @__PURE__ */ import_web.template(`<div style=margin-top:6px>`);
var _tmpl$3 = /* @__PURE__ */ import_web.template(`<div style="display:flex;flex-wrap:wrap;gap:8px 14px">`);
var _tmpl$4 = /* @__PURE__ */ import_web.template(`<span>Auto-route is off in Routing mode.`);
var _tmpl$5 = /* @__PURE__ */ import_web.template(`<div style=display:flex;flex-direction:column;gap:4px><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:4px 0 10px 0"><span style=opacity:0.65;font-size:13px> total · <!> enabled</span></div><div><div style=font-weight:600;margin-bottom:4px>Agents</div><div>Turn an agent on to make it available. Use Edit to change its model or instructions.</div></div><div><div style=font-weight:600;margin-bottom:4px>Routing</div><div>How subagents are picked, how the assistant works with them, and how their sessions are reused.</div><div style=margin-top:4px>Manager plans and verifies; Cowork works alongside the team; Split gives each agent its own subtask.</div><div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:12px;margin-top:10px;align-items:end"><label style=display:flex;flex-direction:column;gap:4px;font-size:13px><span style=opacity:0.75>Max parallel runs</span><input type=number min=1 max=16 style="width:100%;padding:8px;border-radius:6px;border:1px solid rgba(128,128,128,0.35);background-color:rgba(127,127,127,0.08);color:inherit;font:inherit"><span>Applies when you leave the field. 1 to 16.</span></label></div></div><div><div style=font-weight:600;margin-bottom:4px>Run a task</div><div>Write the task, then either pick agents yourself or let routing choose.</div><div style=margin-top:10px></div><div style=margin-top:12px><div style=font-size:13px;font-weight:600;margin-bottom:6px>Choose subagents (for manual run)</div></div><div style=display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center></div></div><div><div style=display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap><div style=font-weight:600>Recent runs</div></div><div>See what each subagent is doing. Running tasks can be cancelled.`);
var _tmpl$6 = /* @__PURE__ */ import_web.template(`<div style="opacity:0.65;padding:12px 0">No subagents yet. Add one to get started.`);
var _tmpl$7 = /* @__PURE__ */ import_web.template(`<div style=opacity:0.6;font-size:12px;margin-top:2px>`);
var _tmpl$8 = /* @__PURE__ */ import_web.template(`<div><div style=padding-top:2px></div><div style=flex:1;min-width:0><div style=display:flex;gap:8px;align-items:center;flex-wrap:wrap><span style=font-weight:600></span><span></span></div><div style=opacity:0.68;font-size:12px;margin-top:3px> · </div></div><div style=padding-top:2px>`);
var _tmpl$9 = /* @__PURE__ */ import_web.template(`<div style="margin-top:6px;padding:6px 8px;border-radius:6px;border:1px solid rgba(214,69,69,0.35);background-color:rgba(214,69,69,0.08);font-size:12px"><div style="color:var(--danger, #d64545)">Model issue (<!>): </div><div style=display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap>`);
var _tmpl$0 = /* @__PURE__ */ import_web.template(`<span style=opacity:0.7>No free alternative found in model list. Open Edit to change model.`);
var _tmpl$1 = /* @__PURE__ */ import_web.template(`<span style=opacity:0.8>Switch to <!>/<!>?`);
var _tmpl$10 = /* @__PURE__ */ import_web.template(`<div>No enabled subagents. Turn one on above first.`);
var _tmpl$11 = /* @__PURE__ */ import_web.template(`<label style=display:inline-flex;align-items:center;gap:8px;font-size:13px;cursor:pointer><input type=checkbox style=width:15px;height:15px><span>`);
var _tmpl$12 = /* @__PURE__ */ import_web.template(`<span>Suggested: <strong></strong>. `);
var _tmpl$13 = /* @__PURE__ */ import_web.template(`<div style=margin-top:8px;font-size:12px;opacity:0.8>`);
var _tmpl$14 = /* @__PURE__ */ import_web.template(`<span>`);
var _tmpl$15 = /* @__PURE__ */ import_web.template(`<div style="opacity:0.65;padding:12px 0">No runs yet.`);
var _tmpl$16 = /* @__PURE__ */ import_web.template(`<div style=padding-top:2px>`);
var _tmpl$17 = /* @__PURE__ */ import_web.template(`<div><div style=flex:1;min-width:0><div style=display:flex;gap:8px;align-items:center;flex-wrap:wrap><strong style=font-size:13px></strong><span style="padding:1px 8px;border-radius:999px;font-size:11px;border:1px solid rgba(128,128,128,0.28)"></span><span style=opacity:0.58;font-size:11px></span></div><div style=opacity:0.78;font-size:12px;margin-top:4px></div><div style=opacity:0.66;font-size:12px;margin-top:3px;white-space:pre-wrap>`);
var _tmpl$18 = /* @__PURE__ */ import_web.template(`<div style="color:var(--danger, #d64545);font-size:13px">`);
var _tmpl$19 = /* @__PURE__ */ import_web.template(`<div style="font-size:12px;color:var(--danger, #d64545)">`);
var _tmpl$20 = /* @__PURE__ */ import_web.template(`<div style=display:flex;flex-direction:column;gap:10px><div style=display:flex;flex-direction:column;gap:6px><div style=font-size:13px;font-weight:600>Model</div><div style=font-size:12px;opacity:0.7>Pick a model from your configured providers (like OpenCode model picker).</div><input placeholder="Filter models (gemini, deepseek, nemotron, ...)"style="width:100%;padding:8px;border-radius:6px;border:1px solid rgba(128,128,128,0.35);background-color:rgba(127,127,127,0.08);color:inherit;font:inherit"><select size=8 style="width:100%;padding:4px;border-radius:6px;border:1px solid rgba(128,128,128,0.35);background-color:rgba(127,127,127,0.08);color:inherit;font:inherit;min-height:180px"><option value>Session default (inherit)</option></select><div style=font-size:12px;opacity:0.75>Selected: <strong></strong> · </div></div><details><summary style=cursor:pointer;font-size:13px;opacity:0.75>Manual model entry (fallback)</summary><div style=margin-top:8px>Use this only if your model does not appear in the list. The selected model above updates from these fields.</div><div style=display:flex;gap:10px;flex-wrap:wrap;margin-top:8px><div style=flex:1;min-width:160px></div><div style=flex:1;min-width:160px></div><div style=width:130px></div></div></details><label style=display:flex;flex-direction:column;gap:4px;font-size:13px><span style=opacity:0.75>Instructions / rules for this subagent</span><textarea rows=5 style="width:100%;resize:vertical;padding:8px;border-radius:6px;border:1px solid rgba(128, 128, 128, 0.3);background:transparent;color:inherit;font:inherit">`);
var _tmpl$21 = /* @__PURE__ */ import_web.template(`<div style=display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap><div></div><div style=display:flex;gap:8px>`);
var _tmpl$22 = /* @__PURE__ */ import_web.template(`<option>`);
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
  padding: "10px 0",
  "border-bottom": "1px solid rgba(128, 128, 128, 0.16)"
};
var sectionStyle = {
  padding: "12px 0",
  "border-top": "1px solid rgba(128, 128, 128, 0.16)"
};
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
  if (state === "done")
    return "Done";
  if (state === "error")
    return "Error";
  if (state === "cancelled")
    return "Cancelled";
  return state || "Unknown";
}
function Manager(props) {
  const ctx = props.ctx;
  const rpc = () => client(ctx);
  const [config, setConfig] = import_solid_js.createSignal(undefined);
  const [runs, setRuns] = import_solid_js.createSignal([]);
  const [error, setError] = import_solid_js.createSignal("");
  const [task, setTask] = import_solid_js.createSignal("");
  const [selected, setSelected] = import_solid_js.createSignal([]);
  const [busy, setBusy] = import_solid_js.createSignal(false);
  const [maxParallel, setMaxParallel] = import_solid_js.createSignal("");
  const [maxTouched, setMaxTouched] = import_solid_js.createSignal(false);
  const [suggestion, setSuggestion] = import_solid_js.createSignal(null);
  const [models, setModels] = import_solid_js.createSignal([]);
  const agents = import_solid_js.createMemo(() => config()?.agents ?? []);
  const enabledAgents = import_solid_js.createMemo(() => agents().filter((agent) => agent.enabled));
  const routing = import_solid_js.createMemo(() => config()?.routing ?? {
    mode: "suggest",
    maxParallel: 2,
    sessionReuse: "per-agent",
    management: "manager"
  });
  const chosen = import_solid_js.createMemo(() => selected().filter((id) => enabledAgents().some((a) => a.id === id)));
  const refresh = async () => {
    try {
      const [nextConfig, nextRuns] = await Promise.all([rpc().configGet({}), rpc().runList({})]);
      if (nextConfig?.config) {
        setConfig(nextConfig.config);
        if (!maxTouched())
          setMaxParallel(String(nextConfig.config.routing?.maxParallel ?? 2));
      }
      if (nextConfig?.error)
        setError(nextConfig.error);
      else
        setError("");
      if (nextRuns?.runs)
        setRuns(nextRuns.runs);
    } catch (cause) {
      setError(message(cause));
    }
  };
  const loadModels = async () => {
    try {
      const result = await ctx.client.model?.list?.({});
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : [];
      setModels(list.map((m) => ({
        providerID: String(m.providerID ?? m.provider ?? ""),
        modelID: String(m.id ?? m.modelID ?? ""),
        name: String(m.name ?? m.id ?? m.modelID ?? "")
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
      await refresh();
    } catch (cause) {
      toast("Could not update subagent", message(cause), "error");
    }
  };
  const openForm = (agent) => {
    ctx.dialogs.open((dialog) => import_web8.createComponent(AgentForm, {
      ctx,
      dialog,
      agent,
      onSaved: () => void refresh(),
      onDelete: agent ? async () => {
        const confirmed = await ctx.dialogs.confirm({
          title: "Delete subagent",
          description: `Delete "${agent.name}"? This cannot be undone.`,
          confirm: "Delete",
          danger: true
        });
        if (!confirmed)
          return;
        try {
          const result = await rpc().agentDelete({
            id: agent.id
          });
          if (!result?.ok)
            return toast("Could not delete subagent", result?.error, "error");
          dialog.close();
          await refresh();
        } catch (cause) {
          toast("Could not delete subagent", message(cause), "error");
        }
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
  const saveMax = async () => {
    const raw = maxParallel().trim();
    if (!raw)
      return;
    const value = Number.parseInt(raw, 10);
    if (!Number.isFinite(value)) {
      toast("Max parallel must be a number", "Use a value from 1 to 16.", "error");
      setMaxParallel(String(routing().maxParallel ?? 2));
      return;
    }
    const next = Math.max(1, Math.min(16, value));
    setMaxParallel(String(next));
    try {
      const result = await rpc().routingSet({
        maxParallel: next
      });
      if (!result?.ok)
        return toast("Could not update routing", result?.error, "error");
      setMaxTouched(false);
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
  const toggleSelected = (id, checked) => {
    setSelected((current) => checked ? [...new Set([...current, id])] : current.filter((item) => item !== id));
  };
  const currentSessionID = () => {
    try {
      const mounted = ctx.sessions?.current?.();
      if (mounted?.id)
        return String(mounted.id);
      const screen = ctx.screen?.current?.();
      if (screen?.session?.id)
        return String(screen.session.id);
    } catch {}
    return;
  };
  const run = async (auto) => {
    const text = task().trim();
    if (!text)
      return;
    if (!auto && chosen().length === 0) {
      toast("Choose a subagent", "Select at least one enabled subagent, or use Auto-route.", "error");
      return;
    }
    setBusy(true);
    try {
      const parentSessionID = currentSessionID();
      const result = await rpc().runStart({
        task: text,
        agentIDs: auto ? [] : chosen(),
        mode: auto ? "auto" : "manual",
        ...parentSessionID ? {
          parentSessionID
        } : {}
      });
      if (!result?.ok)
        return toast("Could not start run", result?.error, "error");
      toast(`Started ${result.runs?.length ?? 0} run${(result.runs?.length ?? 0) === 1 ? "" : "s"}`, undefined, "success");
      setTask("");
      setSuggestion(null);
      await refresh();
    } catch (cause) {
      toast("Could not start run", message(cause), "error");
    } finally {
      setBusy(false);
    }
  };
  const suggest = async () => {
    const text = task().trim();
    if (!text)
      return;
    try {
      const result = await rpc().routeSuggest({
        task: text
      });
      if (!result?.ok)
        return toast("Could not route task", result?.error, "error");
      const match = agents().find((agent) => agent.id === result.suggested);
      if (match?.enabled) {
        setSelected([match.id]);
        setSuggestion({
          id: match.id,
          name: match.name,
          reason: "Selected below. You can change it before running."
        });
      } else if (match) {
        setSuggestion({
          id: match.id,
          name: match.name,
          reason: "This subagent is currently off. Turn it on before running."
        });
      } else {
        setSuggestion({
          reason: "No matching subagent found. Try different keywords or choose one manually."
        });
      }
    } catch (cause) {
      toast("Could not route task", message(cause), "error");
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
  const canAutoRoute = () => Boolean(task().trim()) && routing().mode !== "off" && enabledAgents().length > 0;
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
      var _el$ = _tmpl$5(), _el$3 = _el$.firstChild, _el$4 = _el$3.firstChild, _el$5 = _el$4.firstChild, _el$7 = _el$5.nextSibling, _el$6 = _el$7.nextSibling, _el$8 = _el$3.nextSibling, _el$9 = _el$8.firstChild, _el$0 = _el$9.nextSibling, _el$10 = _el$8.nextSibling, _el$11 = _el$10.firstChild, _el$12 = _el$11.nextSibling, _el$13 = _el$12.nextSibling, _el$14 = _el$13.nextSibling, _el$15 = _el$14.firstChild, _el$16 = _el$15.firstChild, _el$17 = _el$16.nextSibling, _el$18 = _el$17.nextSibling, _el$19 = _el$10.nextSibling, _el$20 = _el$19.firstChild, _el$21 = _el$20.nextSibling, _el$22 = _el$21.nextSibling, _el$23 = _el$22.nextSibling, { firstChild: _el$24, nextSibling: _el$26 } = _el$23, _el$28 = _el$19.nextSibling, _el$29 = _el$28.firstChild, { firstChild: _el$30, nextSibling: _el$31 } = _el$29;
      import_web7.insert(_el$, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return error();
        },
        get children() {
          var _el$2 = _tmpl$();
          import_web7.insert(_el$2, error);
          return _el$2;
        }
      }), _el$3);
      import_web7.insert(_el$3, import_web8.createComponent(ctx.ui.Button, {
        variant: "contrast",
        icon: "plus",
        onClick: () => openForm(null),
        children: "Add subagent"
      }), _el$4);
      import_web7.insert(_el$3, import_web8.createComponent(ctx.ui.Button, {
        icon: "refresh",
        onClick: () => void refresh(),
        children: "Refresh"
      }), _el$4);
      import_web7.insert(_el$4, () => agents().length, _el$5);
      import_web7.insert(_el$4, () => enabledAgents().length, _el$7);
      import_web7.insert(_el$8, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return agents().length > 0;
        },
        get fallback() {
          return _tmpl$6();
        },
        get children() {
          var _el$1 = _tmpl$2();
          import_web7.insert(_el$1, import_web8.createComponent(import_solid_js.For, {
            get each() {
              return agents();
            },
            children: (agent) => (() => {
              var _el$34 = _tmpl$8(), _el$35 = _el$34.firstChild, _el$36 = _el$35.nextSibling, _el$37 = _el$36.firstChild, _el$38 = _el$37.firstChild, _el$39 = _el$38.nextSibling, _el$40 = _el$37.nextSibling, _el$41 = _el$40.firstChild, _el$43 = _el$36.nextSibling;
              import_web7.insert(_el$35, import_web8.createComponent(ctx.ui.Switch, {
                get label() {
                  return `Enable ${agent.name}`;
                },
                hideLabel: true,
                get checked() {
                  return Boolean(agent.enabled);
                },
                onChange: (checked) => void toggle(agent, checked)
              }));
              import_web7.insert(_el$38, () => agent.name);
              import_web7.insert(_el$39, () => agent.enabled ? "Enabled" : "Off");
              import_web7.insert(_el$40, () => agent.role, _el$41);
              import_web7.insert(_el$40, () => modelLabel(agent.model), null);
              import_web7.insert(_el$36, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return agent.description;
                },
                get children() {
                  var _el$42 = _tmpl$7();
                  import_web7.insert(_el$42, () => agent.description);
                  return _el$42;
                }
              }), null);
              import_web7.insert(_el$36, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return lastModelFailure(agent.id);
                },
                children: (run) => {
                  const suggested = suggestFreeModel(agent.model ?? {});
                  return (() => {
                    var _el$44 = _tmpl$9(), _el$45 = _el$44.firstChild, _el$46 = _el$45.firstChild, _el$48 = _el$46.nextSibling, _el$47 = _el$48.nextSibling, _el$49 = _el$45.nextSibling;
                    import_web7.insert(_el$45, () => run().failureKind, _el$48);
                    import_web7.insert(_el$45, () => (run().error || "run failed").slice(0, 140), null);
                    import_web7.insert(_el$49, import_web8.createComponent(import_solid_js.Show, {
                      when: suggested,
                      get fallback() {
                        return _tmpl$0();
                      },
                      children: (m) => [(() => {
                        var _el$51 = _tmpl$1(), _el$52 = _el$51.firstChild, _el$55 = _el$52.nextSibling, _el$53 = _el$55.nextSibling, _el$56 = _el$53.nextSibling, _el$54 = _el$56.nextSibling;
                        import_web7.insert(_el$51, () => m().providerID, _el$55);
                        import_web7.insert(_el$51, () => m().modelID, _el$56);
                        return _el$51;
                      })(), import_web8.createComponent(ctx.ui.Button, {
                        size: "small",
                        variant: "contrast",
                        onClick: () => void switchAgentModel(agent, m()),
                        children: "Switch"
                      })]
                    }), null);
                    import_web7.insert(_el$49, import_web8.createComponent(ctx.ui.Button, {
                      size: "small",
                      onClick: () => openForm(agent),
                      children: "Edit"
                    }), null);
                    return _el$44;
                  })();
                }
              }), null);
              import_web7.insert(_el$43, import_web8.createComponent(ctx.ui.Button, {
                size: "small",
                onClick: () => openForm(agent),
                children: "Edit"
              }));
              import_web5.effect((_p$) => {
                var _v$1 = rowStyle, _v$10 = {
                  ...labelStyle,
                  opacity: agent.enabled ? 0.75 : 0.5
                };
                _p$.e = import_web4.style(_el$34, _v$1, _p$.e);
                _p$.t = import_web4.style(_el$39, _v$10, _p$.t);
                return _p$;
              }, {
                e: undefined,
                t: undefined
              });
              return _el$34;
            })()
          }));
          return _el$1;
        }
      }), null);
      import_web7.insert(_el$14, import_web8.createComponent(ctx.ui.Select, {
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
      }), _el$15);
      import_web7.insert(_el$14, import_web8.createComponent(ctx.ui.Select, {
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
      }), _el$15);
      import_web7.insert(_el$14, import_web8.createComponent(ctx.ui.Select, {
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
      }), _el$15);
      _el$17.$$keydown = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          saveMax();
        }
      };
      _el$17.addEventListener("blur", () => {
        if (maxTouched())
          saveMax();
      });
      _el$17.$$input = (e) => {
        setMaxTouched(true);
        setMaxParallel(e.currentTarget.value);
      };
      import_web7.insert(_el$22, import_web8.createComponent(ctx.ui.TextInput, {
        label: "Task",
        placeholder: "Describe what you want done",
        get value() {
          return task();
        },
        onInput: (value) => {
          setTask(value);
          setSuggestion(null);
        }
      }));
      import_web7.insert(_el$23, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return enabledAgents().length > 0;
        },
        get fallback() {
          return (() => {
            var _el$57 = _tmpl$10();
            import_web5.effect((_$p) => import_web4.style(_el$57, labelStyle, _$p));
            return _el$57;
          })();
        },
        get children() {
          var _el$25 = _tmpl$3();
          import_web7.insert(_el$25, import_web8.createComponent(import_solid_js.For, {
            get each() {
              return enabledAgents();
            },
            children: (agent) => (() => {
              var _el$58 = _tmpl$11(), _el$59 = _el$58.firstChild, _el$60 = _el$59.nextSibling;
              _el$59.addEventListener("change", (e) => toggleSelected(agent.id, e.currentTarget.checked));
              import_web7.insert(_el$60, () => agent.name);
              import_web5.effect(() => _el$59.checked = chosen().includes(agent.id));
              return _el$58;
            })()
          }));
          return _el$25;
        }
      }), null);
      import_web7.insert(_el$23, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return suggestion();
        },
        children: (item) => (() => {
          var _el$61 = _tmpl$13();
          import_web7.insert(_el$61, import_web8.createComponent(import_solid_js.Show, {
            get when() {
              return item().name;
            },
            get fallback() {
              return (() => {
                var _el$66 = _tmpl$14();
                import_web7.insert(_el$66, () => item().reason);
                return _el$66;
              })();
            },
            get children() {
              var _el$62 = _tmpl$12(), _el$63 = _el$62.firstChild, _el$64 = _el$63.nextSibling, _el$65 = _el$64.nextSibling;
              import_web7.insert(_el$64, () => item().name);
              import_web7.insert(_el$62, () => item().reason, null);
              return _el$62;
            }
          }));
          return _el$61;
        })()
      }), null);
      import_web7.insert(_el$26, import_web8.createComponent(ctx.ui.Button, {
        variant: "contrast",
        get disabled() {
          return !task().trim() || chosen().length === 0;
        },
        get busy() {
          return busy();
        },
        onClick: () => void run(false),
        children: "Run selected"
      }), null);
      import_web7.insert(_el$26, import_web8.createComponent(ctx.ui.Button, {
        get disabled() {
          return !canAutoRoute();
        },
        get busy() {
          return busy();
        },
        onClick: () => void run(true),
        children: "Auto-route"
      }), null);
      import_web7.insert(_el$26, import_web8.createComponent(ctx.ui.Button, {
        get disabled() {
          return !task().trim() || enabledAgents().length === 0;
        },
        onClick: () => void suggest(),
        children: "Suggest"
      }), null);
      import_web7.insert(_el$26, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return routing().mode === "off";
        },
        get children() {
          var _el$27 = _tmpl$4();
          import_web5.effect((_$p) => import_web4.style(_el$27, labelStyle, _$p));
          return _el$27;
        }
      }), null);
      import_web7.insert(_el$29, import_web8.createComponent(ctx.ui.Button, {
        size: "small",
        onClick: () => void clearRuns(),
        children: "Clear finished runs"
      }), null);
      import_web7.insert(_el$28, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return runs().length > 0;
        },
        get fallback() {
          return _tmpl$15();
        },
        get children() {
          var _el$32 = _tmpl$2();
          import_web7.insert(_el$32, import_web8.createComponent(import_solid_js.For, {
            get each() {
              return runs().slice(-12).reverse();
            },
            children: (run) => (() => {
              var _el$68 = _tmpl$17(), _el$69 = _el$68.firstChild, _el$70 = _el$69.firstChild, _el$71 = _el$70.firstChild, _el$72 = _el$71.nextSibling, _el$73 = _el$72.nextSibling, _el$74 = _el$70.nextSibling, _el$75 = _el$74.nextSibling;
              import_web7.insert(_el$71, () => run.agentName);
              import_web7.insert(_el$72, () => stateLabel(String(run.state ?? "")));
              import_web7.insert(_el$73, () => modelLabel(run.model));
              import_web7.insert(_el$74, () => run.task);
              import_web7.insert(_el$75, (() => {
                var _c$ = import_web6.memo(() => !!run.error);
                return () => _c$() ? `Problem: ${run.error}` : import_web6.memo(() => run.state === "running")() ? import_web6.memo(() => !!run.summary)() ? `Working: ${run.summary}` : "Working..." : import_web6.memo(() => run.state === "queued")() ? "Waiting in queue" : run.summary || "Finished";
              })());
              import_web7.insert(_el$68, import_web8.createComponent(import_solid_js.Show, {
                get when() {
                  return run.state === "queued" || run.state === "running";
                },
                get children() {
                  var _el$76 = _tmpl$16();
                  import_web7.insert(_el$76, import_web8.createComponent(ctx.ui.Button, {
                    size: "small",
                    variant: "danger",
                    onClick: () => void cancel(run),
                    children: "Cancel"
                  }));
                  return _el$76;
                }
              }), null);
              import_web5.effect((_p$) => {
                var _v$11 = rowStyle, _v$12 = run.state === "running" ? "rgba(127,127,127,0.12)" : "transparent", _v$13 = run.state === "running" || run.state === "queued" ? 1 : 0.72;
                _p$.e = import_web4.style(_el$68, _v$11, _p$.e);
                _v$12 !== _p$.t && import_web3.setStyleProperty(_el$72, "background", _p$.t = _v$12);
                _v$13 !== _p$.a && import_web3.setStyleProperty(_el$72, "opacity", _p$.a = _v$13);
                return _p$;
              }, {
                e: undefined,
                t: undefined,
                a: undefined
              });
              return _el$68;
            })()
          }));
          return _el$32;
        }
      }), null);
      import_web5.effect((_p$) => {
        var _v$ = sectionStyle, _v$2 = labelStyle, _v$3 = sectionStyle, _v$4 = labelStyle, _v$5 = {
          ...labelStyle
        }, _v$6 = labelStyle, _v$7 = sectionStyle, _v$8 = labelStyle, _v$9 = sectionStyle, _v$0 = labelStyle;
        _p$.e = import_web4.style(_el$8, _v$, _p$.e);
        _p$.t = import_web4.style(_el$0, _v$2, _p$.t);
        _p$.a = import_web4.style(_el$10, _v$3, _p$.a);
        _p$.o = import_web4.style(_el$12, _v$4, _p$.o);
        _p$.i = import_web4.style(_el$13, _v$5, _p$.i);
        _p$.n = import_web4.style(_el$18, _v$6, _p$.n);
        _p$.s = import_web4.style(_el$19, _v$7, _p$.s);
        _p$.h = import_web4.style(_el$21, _v$8, _p$.h);
        _p$.r = import_web4.style(_el$28, _v$9, _p$.r);
        _p$.d = import_web4.style(_el$31, _v$0, _p$.d);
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
        d: undefined
      });
      import_web5.effect(() => _el$17.value = maxParallel());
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
  const loadModels = async () => {
    try {
      const result = await ctx.client.model?.list?.({});
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : [];
      const normalized = list.map((m) => ({
        providerID: String(m.providerID ?? m.provider ?? ""),
        modelID: String(m.id ?? m.modelID ?? ""),
        name: String(m.name ?? m.id ?? m.modelID ?? "")
      })).filter((m) => m.providerID && m.modelID).sort((a, b) => {
        const p = a.providerID.localeCompare(b.providerID);
        return p !== 0 ? p : a.name.localeCompare(b.name);
      });
      setModels(normalized);
      const val = providerID().trim() && modelID().trim() ? `${providerID().trim()}/${modelID().trim()}` : "";
      setModelPick(val);
      if (normalized.length === 0)
        setModelsError("No models were returned. You can enter a model manually below.");
    } catch (e) {
      setModelsError(message(e));
    }
  };
  import_solid_js.onMount(() => {
    loadModels();
  });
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
      return;
    }
    const idx = value.indexOf("/");
    if (idx <= 0)
      return;
    setProviderID(value.slice(0, idx));
    setModelID(value.slice(idx + 1));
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
  return import_web8.createComponent(ctx.ui.Dialog, {
    title: existing ? "Edit subagent" : "Add subagent",
    size: "large",
    get footer() {
      return (() => {
        var _el$100 = _tmpl$21(), _el$101 = _el$100.firstChild, _el$102 = _el$101.nextSibling;
        import_web7.insert(_el$101, import_web8.createComponent(import_solid_js.Show, {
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
        import_web7.insert(_el$102, import_web8.createComponent(ctx.ui.Button, {
          get onClick() {
            return props.dialog.close;
          },
          children: "Cancel"
        }), null);
        import_web7.insert(_el$102, import_web8.createComponent(ctx.ui.Button, {
          variant: "contrast",
          get busy() {
            return saving();
          },
          onClick: () => void save(),
          children: "Save"
        }), null);
        return _el$100;
      })();
    },
    get children() {
      var _el$77 = _tmpl$20(), _el$79 = _el$77.firstChild, _el$80 = _el$79.firstChild, _el$81 = _el$80.nextSibling, _el$82 = _el$81.nextSibling, _el$83 = _el$82.nextSibling, { firstChild: _el$84, nextSibling: _el$85 } = _el$83, _el$86 = _el$85.firstChild, _el$87 = _el$86.nextSibling, _el$88 = _el$87.nextSibling, _el$90 = _el$79.nextSibling, _el$91 = _el$90.firstChild, _el$92 = _el$91.nextSibling, _el$93 = _el$92.nextSibling, _el$94 = _el$93.firstChild, _el$95 = _el$94.nextSibling, _el$96 = _el$95.nextSibling, _el$97 = _el$90.nextSibling, _el$98 = _el$97.firstChild, _el$99 = _el$98.nextSibling;
      import_web7.insert(_el$77, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return error();
        },
        get children() {
          var _el$78 = _tmpl$18();
          import_web7.insert(_el$78, error);
          return _el$78;
        }
      }), _el$79);
      import_web7.insert(_el$77, import_web8.createComponent(ctx.ui.TextInput, {
        label: "Name",
        get value() {
          return name();
        },
        onInput: setName,
        autofocus: true
      }), _el$79);
      import_web7.insert(_el$77, import_web8.createComponent(ctx.ui.TextInput, {
        label: "Description",
        placeholder: "What this subagent is for (e.g. debug, design, docs)",
        get value() {
          return description();
        },
        onInput: setDescription
      }), _el$79);
      import_web7.insert(_el$77, import_web8.createComponent(ctx.ui.Select, {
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
      }), _el$79);
      _el$82.$$input = (e) => setModelQuery(e.currentTarget.value);
      _el$83.addEventListener("change", (e) => pickModel(e.currentTarget.value));
      import_web7.insert(_el$83, import_web8.createComponent(import_solid_js.For, {
        get each() {
          return filteredModels();
        },
        children: (m) => {
          const val = `${m.providerID}/${m.modelID}`;
          const label = m.manual ? `${m.providerID} / ${m.modelID} (manual entry)` : `${m.providerID} / ${m.name}  (${m.modelID})`;
          return (() => {
            var _el$103 = _tmpl$22();
            _el$103.value = val;
            import_web7.insert(_el$103, label);
            return _el$103;
          })();
        }
      }), null);
      import_web7.insert(_el$87, () => modelValue() || "Session default (inherit)");
      import_web7.insert(_el$85, (() => {
        var _c$2 = import_web6.memo(() => !!models().length);
        return () => _c$2() ? `${filteredModels().length}/${models().length} shown` : modelsError() ? "Model list unavailable" : "Loading models...";
      })(), null);
      import_web7.insert(_el$79, import_web8.createComponent(import_solid_js.Show, {
        get when() {
          return modelsError();
        },
        get children() {
          var _el$89 = _tmpl$19();
          import_web7.insert(_el$89, modelsError);
          return _el$89;
        }
      }), null);
      import_web7.insert(_el$94, import_web8.createComponent(ctx.ui.TextInput, {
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
      import_web7.insert(_el$95, import_web8.createComponent(ctx.ui.TextInput, {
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
      import_web7.insert(_el$96, import_web8.createComponent(ctx.ui.TextInput, {
        label: "Variant",
        placeholder: "optional",
        get value() {
          return variant();
        },
        onInput: setVariant
      }));
      _el$99.$$input = (event) => setInstructions(event.currentTarget.value);
      import_web7.insert(_el$77, import_web8.createComponent(ctx.ui.TextInput, {
        label: "Keywords (routing hints)",
        placeholder: "comma separated, e.g. debug, error, stacktrace",
        get value() {
          return keywords();
        },
        onInput: setKeywords
      }), null);
      import_web5.effect((_$p) => import_web4.style(_el$92, {
        ...labelStyle
      }, _$p));
      import_web5.effect(() => _el$82.value = modelQuery());
      import_web5.effect(() => _el$83.value = modelPick());
      import_web5.effect(() => _el$99.value = instructions());
      return _el$77;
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
import_web2.delegateEvents(["input", "keydown"]);
