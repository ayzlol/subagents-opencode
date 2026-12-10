/** @jsxImportSource solid-js */
import { For, Show, createMemo, createSignal, onCleanup, onMount } from "solid-js"
import type {
  Command as CommandItem,
  ComposerPill as ComposerPillValue,
  Context,
  DialogHandle,
  Registry,
  TitlebarItem as TitlebarItemValue,
} from "@opencode/plugin/gui"
import { SUBAGENTS_RPC } from "./gui-contract.js"
import { ROLE_PRESETS } from "./config/defaults.js"
import { modelLabel, slugify } from "./config/types.js"
import {
  badgeStyle,
  failureLabel,
  fmtDuration,
  headingStyle,
  labelStyle,
  mergeConfigRefs,
  mergeRunRefs,
  ROLES,
  rowStyle,
  runTiming,
  sameJson,
  sectionStyle,
  sessionReuseValue,
  stateColors,
  stateLabel,
  TEAM_MODES,
  teamModeLabel,
  teamModeValue,
} from "./gui/helpers.js"

type Any = Record<string, any>

/**
 * Registry tokens are plain `{ kind, id }` values. Importing the real ones
 * from `@opencode/plugin/gui` would make the prebuilt CommonJS bundle require
 * a module the desktop app does not expose to plugins. The type-only imports
 * above keep the item shapes checked without adding a runtime dependency.
 */
const registry = <T,>(id: string) => ({ kind: "registry", id }) as unknown as Registry<T>
const TitlebarItem = registry<TitlebarItemValue>("titlebar-item")
const Command = registry<CommandItem>("command")
const ComposerPill = registry<ComposerPillValue>("composer-pill")

function client(ctx: Context) {
  return ctx.client.rpc(SUBAGENTS_RPC as any) as any
}

function openManager(ctx: Context) {
  ctx.dialogs.open((dialog) => <Manager ctx={ctx} dialog={dialog} />)
}

function message(error: unknown) {
  if (error instanceof Error && error.message.trim()) return error.message
  if (typeof error === "string" && error.trim()) return error
  return "Something went wrong."
}

function Manager(props: { ctx: Context; dialog: DialogHandle }) {
  const ctx = props.ctx
  const rpc = () => client(ctx)

  const [config, setConfig] = createSignal<Any | undefined>(undefined)
  const [runs, setRuns] = createSignal<Any[]>([])
  const [error, setError] = createSignal("")
  const [configPath, setConfigPath] = createSignal("")
  const [configScopes, setConfigScopes] = createSignal<Record<string, string>>({})
  const [configSources, setConfigSources] = createSignal<Any | undefined>(undefined)
  const [configWarnings, setConfigWarnings] = createSignal<string[]>([])
  const [configOverrides, setConfigOverrides] = createSignal<string[]>([])
  const [models, setModels] = createSignal<Any[]>([])
  let rootEl: any

  const agents = createMemo<Any[]>(() => config()?.agents ?? [])
  const enabledAgents = createMemo<Any[]>(() => agents().filter((agent) => agent.enabled))
  const routing = createMemo<Any>(
    () => config()?.routing ?? { mode: "suggest", maxParallel: 2, sessionReuse: "per-agent", management: "manager" },
  )
  const runningCount = createMemo(() => runs().filter((run) => run.state === "running").length)
  const queuedCount = createMemo(() => runs().filter((run) => run.state === "queued").length)

  const captureScroll = (): [any, number][] => {
    const saved: [any, number][] = []
    let node: any = rootEl
    while (node) {
      if (node.scrollTop > 0 && node.scrollHeight > node.clientHeight) saved.push([node, node.scrollTop])
      node = node.parentElement ?? undefined
    }
    return saved
  }

  const restoreScroll = (saved: [any, number][]) => {
    if (saved.length === 0) return
    const apply = () => { for (const [el, top] of saved) el.scrollTop = top }
    const raf = (globalThis as any).requestAnimationFrame
    if (typeof raf === "function") raf(apply)
    else setTimeout(apply, 0)
  }

  const refresh = async () => {
    const savedScroll = captureScroll()
    try {
      const [nextConfig, nextRuns] = await Promise.all([rpc().configGet({}), rpc().runList({})])
      if (nextConfig?.config) {
        setConfig((previous) => mergeConfigRefs(previous, nextConfig.config))
      }
      if (typeof nextConfig?.path === "string" && nextConfig.path !== configPath()) {
        setConfigPath(nextConfig.path)
      }
      setConfigScopes(nextConfig?.scopes && typeof nextConfig.scopes === "object" ? nextConfig.scopes : {})
      setConfigSources(nextConfig?.sources)
      setConfigWarnings(Array.isArray(nextConfig?.warnings) ? nextConfig.warnings.map(String) : [])
      setConfigOverrides(Array.isArray(nextConfig?.overrides) ? nextConfig.overrides.map(String) : [])
      const nextError = nextConfig?.error ?? ""
      if (nextError !== error()) setError(nextError)
      if (nextRuns?.runs) {
        setRuns((previous) => mergeRunRefs(previous, nextRuns.runs))
      }
    } catch (cause) {
      setError(message(cause))
    }
    restoreScroll(savedScroll)
  }

  const loadModels = async () => {
    try {
      const result: any = await (ctx.client as any).model?.list?.({})
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : []
      setModels(list.map((m: Any) => ({
        providerID: String(m.providerID ?? m.provider ?? ""),
        modelID: String(m.id ?? m.modelID ?? ""),
        name: String(m.name ?? m.id ?? m.modelID ?? ""),
        variants: Array.isArray(m.variants) ? m.variants.map((v: Any) => String(typeof v === "string" ? v : v?.id ?? "")).filter(Boolean) : [],
      })).filter((m: Any) => m.providerID && m.modelID))
    } catch {}
  }

  const modelKey = (m: Any) => `${m?.providerID ?? ""}/${m?.modelID ?? ""}`
  const isFreeModel = (m: Any) => {
    const id = `${m?.providerID ?? ""}/${m?.modelID ?? ""} ${m?.name ?? ""}`.toLowerCase()
    return id.includes("free") || id.includes(":free") || id.endsWith("-free")
  }
  const suggestFreeModel = (current: Any) => {
    const cur = modelKey(current)
    const all = models()
    const free = all.filter((m) => isFreeModel(m) && modelKey(m) !== cur)
    return free[0] ?? null
  }
  const lastModelFailure = (agentID: string) => {
    const list = runs().filter((r) => r.agentID === agentID && r.state === "failed" && (r.failureKind === "rate_limit" || r.failureKind === "model_unavailable" || r.failureKind === "model_not_found"))
    return list[list.length - 1] ?? null
  }
  const sharedSource = () => {
    const sources = configSources()
    return sources?.global?.exists ? sources.global : null
  }
  const agentScope = (agent: Any) => (configScopes()[String(agent?.id ?? "")] === "global" ? "global" : "project")
  const agentOverride = (agent: Any) => configOverrides().includes(String(agent?.id ?? ""))
  const modelListReady = () => models().length > 0
  const modelAvailable = (agent: Any) => {
    const model = agent?.model
    if (!model || !model.providerID || !model.modelID || !modelListReady()) return true
    return models().some((entry: Any) => entry.providerID === model.providerID && entry.modelID === model.modelID)
  }
  const switchAgentModel = async (agent: Any, model: Any) => {
    try {
      const next = { ...agent, model: { providerID: model.providerID, modelID: model.modelID }, updatedAt: new Date().toISOString() }
      const result = await rpc().agentSave({ agent: next })
      if (!result?.ok) return toast("Could not switch model", result?.error, "error")
      toast("Model switched", `${agent.name} -> ${model.providerID}/${model.modelID}`, "success")
      await refresh()
    } catch (cause) {
      toast("Could not switch model", message(cause), "error")
    }
  }

  onMount(() => {
    void refresh()
    void loadModels()
    const offConfig = rpc().events.on("configChanged", () => void refresh())
    const offRuns = rpc().events.on("runsChanged", () => void refresh())
    const timer = setInterval(() => void refresh(), 4000)
    onCleanup(() => {
      offConfig()
      offRuns()
      clearInterval(timer)
    })
  })

  const toast = (title: string, description?: string, variant: "default" | "success" | "error" = "default") => {
    try {
      ctx.toast.show({ title, description, variant })
    } catch {
      // Toasts are cosmetic.
    }
  }

  const toggle = async (agent: Any, enabled: boolean) => {
    try {
      const result = await rpc().agentToggle({ id: agent.id, enabled })
      if (!result?.ok) return toast("Could not update subagent", result?.error, "error")
      toast(enabled ? "Subagent enabled" : "Subagent disabled", agent.name, "success")
      await refresh()
    } catch (cause) {
      toast("Could not update subagent", message(cause), "error")
    }
  }

  const deleteAgent = async (agent: Any) => {
    const shared = agentScope(agent) === "global"
    const confirmed = await ctx.dialogs.confirm({
      title: shared ? "Delete shared subagent" : "Delete subagent",
      description: shared
        ? `"${agent.name}" is defined in the shared config and is used by every project. Delete it there? This cannot be undone.`
        : `Delete "${agent.name}"? This cannot be undone.`,
      confirm: "Delete",
      danger: true,
    })
    if (!confirmed) return false
    try {
      const result = await rpc().agentDelete({ id: agent.id })
      if (!result?.ok) {
        toast("Could not delete subagent", result?.error, "error")
        return false
      }
      const deletedCount = Array.isArray(result?.deletedSessions) ? result.deletedSessions.length : 0
      toast("Subagent deleted", deletedCount > 0 ? `${agent.name} · ${deletedCount} session(s) deleted` : agent.name, "success")
      await refresh()
      return true
    } catch (cause) {
      toast("Could not delete subagent", message(cause), "error")
      return false
    }
  }

  const openForm = (agent: Any | null) => {
    ctx.dialogs.open((dialog) => (
      <AgentForm
        ctx={ctx}
        dialog={dialog}
        agent={agent}
        onSaved={() => void refresh()}
        onDelete={
          agent
            ? async () => {
                if (await deleteAgent(agent)) dialog.close()
              }
            : undefined
        }
      />
    ))
  }

  const setMode = async (mode: string) => {
    try {
      const result = await rpc().routingSet({ mode })
      if (!result?.ok) return toast("Could not update routing", result?.error, "error")
      await refresh()
    } catch (cause) {
      toast("Could not update routing", message(cause), "error")
    }
  }

  const setMaxParallelNow = async (value: string) => {
    const parsed = Number.parseInt(value, 10)
    if (!Number.isFinite(parsed)) return
    const next = Math.max(1, Math.min(16, parsed))
    try {
      const result = await rpc().routingSet({ maxParallel: next })
      if (!result?.ok) return toast("Could not update routing", result?.error, "error")
      await refresh()
    } catch (cause) {
      toast("Could not update routing", message(cause), "error")
    }
  }

  const setSessionReuse = async (sessionReuse: string) => {
    try {
      const result = await rpc().routingSet({ sessionReuse })
      if (!result?.ok) return toast("Could not update routing", result?.error, "error")
      await refresh()
    } catch (cause) {
      toast("Could not update routing", message(cause), "error")
    }
  }

  const setManagement = async (management: string) => {
    try {
      const result = await rpc().routingSet({ management })
      if (!result?.ok) return toast("Could not update team style", result?.error, "error")
      await refresh()
    } catch (cause) {
      toast("Could not update team style", message(cause), "error")
    }
  }

  const reloadConfig = async () => {
    try {
      const result = await rpc().configReload({})
      if (!result?.ok) return toast("Could not reload config", result?.error, "error")
      if (typeof result?.path === "string") setConfigPath(result.path)
      toast("Config reloaded", result?.path ?? "", "success")
      await refresh()
    } catch (cause) {
      toast("Could not reload config", message(cause), "error")
    }
  }

  const copyText = async (text: string) => {
    const fallbackCopy = () => {
      const doc = (globalThis as any).document
      if (!doc?.createElement) throw new Error("clipboard unavailable")
      const area = doc.createElement("textarea")
      area.value = text
      area.style.position = "absolute"
      area.style.left = "-9999px"
      doc.body.appendChild(area)
      area.select()
      const ok = doc.execCommand?.("copy")
      doc.body.removeChild(area)
      if (!ok) throw new Error("copy unavailable")
    }
    try {
      const nav = (globalThis as any).navigator
      if (nav?.clipboard?.writeText) {
        try {
          await nav.clipboard.writeText(text)
        } catch {
          fallbackCopy()
        }
      } else {
        fallbackCopy()
      }
      toast("Copied", text, "success")
    } catch {
      toast("Could not copy", text, "error")
    }
  }

  const setRunTimeout = async (value: string) => {
    const parsed = Number.parseInt(value, 10)
    if (!Number.isFinite(parsed)) return
    try {
      const result = await rpc().routingSet({ runTimeoutMs: parsed })
      if (!result?.ok) return toast("Could not update routing", result?.error, "error")
      await refresh()
    } catch (cause) {
      toast("Could not update routing", message(cause), "error")
    }
  }

  const setRetryTransient = async (enabled: boolean) => {
    try {
      const result = await rpc().routingSet({ retryTransient: enabled })
      if (!result?.ok) return toast("Could not update routing", result?.error, "error")
      await refresh()
    } catch (cause) {
      toast("Could not update routing", message(cause), "error")
    }
  }

  const setKeepSessions = async (enabled: boolean) => {
    try {
      const result = await rpc().routingSet({ keepSessions: enabled })
      if (!result?.ok) return toast("Could not update routing", result?.error, "error")
      if (!enabled) toast("Finished sessions deleted", "Existing finished sessions were removed.", "success")
      await refresh()
    } catch (cause) {
      toast("Could not update routing", message(cause), "error")
    }
  }

  const openRunSession = (run: Any) => {
    const sessionID = run.sessionID ? String(run.sessionID) : ""
    if (!sessionID) return
    try {
      const tabs = (ctx as any).tabs
      if (!tabs?.open) throw new Error("Session tabs are unavailable in this host.")
      const listed: Any[] = (ctx as any).sessions?.list?.() ?? []
      const match = listed.find((entry: Any) => entry?.id === sessionID)
      let serverID: string | undefined =
        typeof match?.server === "string" ? match.server : match?.server?.id
      if (!serverID) {
        const servers = (ctx as any).servers
        const ids: string[] = servers?.list?.() ?? []
        for (const id of ids) {
          if (servers?.get?.(id)?.builtin) {
            serverID = id
            break
          }
        }
        serverID ??= ids[0]
      }
      if (!serverID) {
        toast("Could not open session", "No server is available for this session.", "error")
        return
      }
      tabs.open({ server: serverID, id: sessionID }, { focus: true })
      props.dialog.close()
    } catch (cause) {
      toast("Could not open session", message(cause), "error")
    }
  }

  const cancel = async (run: Any) => {
    try {
      const result = await rpc().runCancel({ runID: run.runID })
      if (!result?.ok) return toast("Could not cancel run", result?.error, "error")
      await refresh()
    } catch (cause) {
      toast("Could not cancel run", message(cause), "error")
    }
  }

  const clearRuns = async () => {
    const hasFinished = runs().some((run) => !["queued", "running"].includes(run.state))
    if (!hasFinished) {
      toast("No finished runs", "There are no finished runs to clear.", "default")
      return
    }
    const confirmed = await ctx.dialogs.confirm({
      title: "Clear finished runs",
      description: "Remove finished runs and delete their sessions? Running tasks will stay.",
      confirm: "Clear",
    })
    if (!confirmed) return
    try {
      await rpc().runClear()
      await refresh()
    } catch (cause) {
      toast("Could not clear runs", message(cause), "error")
    }
  }


  const queuePosition = (runID: string) =>
    runs().filter((run) => run.state === "queued").findIndex((run) => run.runID === runID) + 1

  const timeoutOptions = () => {
    const known = [
      { value: "0", label: "Off" },
      { value: "120000", label: "2 minutes" },
      { value: "300000", label: "5 minutes" },
      { value: "600000", label: "10 minutes" },
      { value: "1200000", label: "20 minutes" },
      { value: "1800000", label: "30 minutes" },
      { value: "3600000", label: "1 hour" },
      { value: "7200000", label: "2 hours" },
    ]
    const current = Number(routing().runTimeoutMs ?? 1800000)
    if (!known.some((option) => option.value === String(current))) {
      known.push({
        value: String(current),
        label: current % 60000 === 0 ? `${current / 60000} minutes (custom)` : `${Math.round(current / 1000)} seconds (custom)`,
      })
    }
    return known
  }

  return (
    <ctx.ui.Dialog
      title="Subagents"
      description="Create helpers, pick where they run, and see what they are doing."
      size="x-large"
      footer={
        <ctx.ui.Button variant="neutral" onClick={props.dialog.close}>
          Close
        </ctx.ui.Button>
      }
    >
      <div ref={(el: any) => { rootEl = el }} style={{ display: "flex", "flex-direction": "column", gap: "4px" }}>
        <Show when={error()}>
          <div style={{ color: "var(--danger, #d64545)", "font-size": "13px", padding: "8px 0" }}>{error()}</div>
        </Show>
        <Show when={configPath()}>
          <div style={{ display: "flex", "align-items": "center", gap: "8px", padding: "2px 0 8px 0", "flex-wrap": "wrap" }}>
            <span style={{ ...labelStyle, "font-family": "ui-monospace, monospace", "word-break": "break-all" }}>Config: {configPath()}</span>
            <ctx.ui.Button size="small" onClick={() => void copyText(configPath())}>Copy path</ctx.ui.Button>
          </div>
          <Show when={sharedSource()}>
            <div style={{ ...labelStyle, "font-family": "ui-monospace, monospace", "word-break": "break-all", "padding-bottom": "6px" }}>
              Shared: {String(sharedSource()?.path ?? "")} · {Number(sharedSource()?.agents ?? 0)} shared agent(s). Project config overrides shared on conflicts.
            </div>
          </Show>
          <Show when={configWarnings().length > 0}>
            <div style={{ "font-size": "12px", color: "var(--warning, #d69b45)", "padding-bottom": "6px" }}>
              Config warning: {configWarnings().join(" · ")}
            </div>
          </Show>
        </Show>

        <div style={{ display: "flex", "align-items": "center", gap: "10px", "flex-wrap": "wrap", padding: "4px 0 12px 0" }}>
          <ctx.ui.Button variant="contrast" icon="plus" onClick={() => openForm(null)}>
            Add subagent
          </ctx.ui.Button>
          <ctx.ui.Button icon="refresh" onClick={() => void refresh()}>
            Refresh
          </ctx.ui.Button>
          <ctx.ui.Button onClick={() => void reloadConfig()}>
            Reload config
          </ctx.ui.Button>
          <span style={badgeStyle}>{agents().length} total</span>
          <span style={badgeStyle}>{enabledAgents().length} enabled</span>
          <span style={{ ...badgeStyle, ...stateColors("running") }}>{runningCount()} running</span>
          <span style={{ ...badgeStyle, ...stateColors("queued") }}>{queuedCount()} queued</span>
        </div>

        <Show when={runningCount() > 0 || queuedCount() > 0}>
          <div style={sectionStyle}>
            <div style={headingStyle}>Live now</div>
            <div style={labelStyle}>{runningCount()} running · {queuedCount()} queued — updates live.</div>
            <div style={{ "margin-top": "8px" }}>
              <For each={runs().filter((run: Any) => run.state === "running" || run.state === "queued")}>
                {(run: Any) => (
                  <div
                    title={run.sessionID ? `Open session ${run.sessionID}` : undefined}
                    onClick={() => openRunSession(run)}
                    style={{ display: "flex", gap: "10px", "align-items": "flex-start", padding: "7px 0", "border-top": "1px solid rgba(128,128,128,0.16)", cursor: run.sessionID ? "pointer" : "default" }}
                  >
                    <span style={{ width: "8px", height: "8px", "border-radius": "50%", "margin-top": "5px", "flex": "none", background: run.state === "running" ? "var(--accent, #888)" : "rgba(128,128,128,0.55)" }} />
                    <div style={{ flex: 1, "min-width": 0 }}>
                      <div style={{ display: "flex", gap: "8px", "align-items": "center", "flex-wrap": "wrap" }}>
                        <strong style={{ "font-size": "13px" }}>{run.agentName}</strong>
                        <span style={{ ...badgeStyle, ...stateColors(String(run.state ?? "")) }}>{stateLabel(String(run.state ?? ""))}</span>
                        <span style={{ opacity: 0.72, "font-size": "11px", "font-family": "ui-monospace, monospace" }}>{modelLabel(run.actualModel ?? run.model)}</span>
                        <span style={{ opacity: 0.7, "font-size": "11px" }}>{runTiming(run)}</span>
                        <Show when={run.state === "queued" && queuePosition(run.runID) > 0}>
                          <span style={{ opacity: 0.7, "font-size": "11px" }}>#{queuePosition(run.runID)} in queue</span>
                        </Show>
                      </div>
                      <div style={{ opacity: 0.75, "font-size": "12px", "margin-top": "2px" }}>{run.task}</div>
                      <Show when={run.state === "running"}>
                        <div style={{ "font-size": "12px", "margin-top": "2px", "font-family": "ui-monospace, monospace", "white-space": "pre-wrap", "word-break": "break-all" }}>
                          {run.activity ? `Now: ${run.activity}` : (run.phase ?? "Working…")}
                        </div>
                      </Show>
                    </div>
                    <div style={{ display: "flex", "flex-direction": "column", gap: "6px" }}>
                      <Show when={run.sessionID}>
                        <ctx.ui.Button size="small" variant="contrast" onClick={() => openRunSession(run)}>Open</ctx.ui.Button>
                      </Show>
                      <Show when={run.state === "queued" || run.state === "running"}>
                        <ctx.ui.Button size="small" variant="danger" onClick={(e: any) => { e?.stopPropagation?.(); void cancel(run) }}>Cancel</ctx.ui.Button>
                      </Show>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>

        <div style={sectionStyle}>
          <div style={headingStyle}>Agents</div>
          <div style={labelStyle}>Off agents cannot run. Edit changes model, role, rules, and capabilities. Delete removes the agent for good.</div>
          <Show
            when={agents().length > 0}
            fallback={<div style={{ opacity: 0.65, padding: "12px 0" }}>No subagents yet. Add one to get started.</div>}
          >
            <div style={{ "margin-top": "10px" }}>
              <For each={agents()}>
                {(agent) => (
                  <div style={{ ...rowStyle, opacity: agent.enabled ? 1 : 0.62 }}>
                    <div style={{ "padding-top": "2px" }}>
                      <ctx.ui.Switch
                        label={`Enable ${agent.name}`}
                        hideLabel
                        checked={Boolean(agent.enabled)}
                        onChange={(checked) => void toggle(agent, checked)}
                      />
                    </div>
                    <div style={{ flex: 1, "min-width": 0 }}>
                      <div style={{ display: "flex", gap: "8px", "align-items": "center", "flex-wrap": "wrap" }}>
                        <span style={{ "font-weight": 650, "font-size": "15px" }}>{agent.name}</span>
                        <span style={badgeStyle}>{agent.role}</span>
                        <span style={{ ...badgeStyle, ...(agent.enabled ? stateColors("completed") : stateColors("failed")) }}>
                          {agent.enabled ? "Enabled" : "Off"}
                        </span>
                        <Show when={configSources()?.global?.exists}>
                          <span style={badgeStyle}>
                            {agentScope(agent) === "global" ? "Shared" : agentOverride(agent) ? "Project override" : "Project"}
                          </span>
                        </Show>
                        <Show when={!modelAvailable(agent)}>
                          <span style={{ ...badgeStyle, ...stateColors("failed") }}>Model not found</span>
                        </Show>
                      </div>
                      <div style={{ "font-size": "12px", "margin-top": "4px" }}>
                        <span style={{ opacity: 0.62 }}>Model: </span>
                        <strong>{modelLabel(agent.model)}</strong>
                        <span style={{ opacity: 0.5, "margin-left": "8px", "font-family": "ui-monospace, monospace" }}>subagent_{agent.id}</span>
                      </div>
                      <Show when={agent.description}>
                        <div style={{ opacity: 0.68, "font-size": "12px", "margin-top": "3px" }}>{agent.description}</div>
                      </Show>
                      <Show when={(agent.capabilities?.deniedSkills?.length ?? 0) + (agent.capabilities?.deniedMcp?.length ?? 0) + (agent.capabilities?.deniedPlugins?.length ?? 0) > 0}>
                        <div style={{ opacity: 0.72, "font-size": "12px", "margin-top": "3px" }}>
                          Blocked:
                          {(agent.capabilities?.deniedSkills?.length ?? 0) > 0 ? ` ${(agent.capabilities.deniedSkills ?? []).join(", ")} (skills)` : ""}
                          {(agent.capabilities?.deniedMcp?.length ?? 0) > 0 ? ` ${(agent.capabilities.deniedMcp ?? []).join(", ")} (MCP)` : ""}
                          {(agent.capabilities?.deniedPlugins?.length ?? 0) > 0 ? ` ${(agent.capabilities.deniedPlugins ?? []).join(", ")} (plugins)` : ""}
                        </div>
                      </Show>
                      <Show when={lastModelFailure(agent.id)}>
                        {(run: any) => {
                          const suggested = suggestFreeModel(agent.model ?? {})
                          return (
                            <div style={{ "margin-top": "6px", padding: "6px 8px", "border-radius": "8px", border: "1px solid rgba(214,69,69,0.35)", "background-color": "rgba(214,69,69,0.08)", "font-size": "12px" }}>
                              <div style={{ color: "var(--danger, #d64545)" }}>
                                Model issue ({failureLabel(run().failureKind) || run().failureKind}): {(run().error || "run failed").slice(0, 140)}
                              </div>
                              <div style={{ display: "flex", gap: "8px", "align-items": "center", "margin-top": "6px", "flex-wrap": "wrap" }}>
                                <Show when={suggested} fallback={<span style={{ opacity: 0.7 }}>No free alternative found in model list. Open Edit to change model.</span>}>
                                  {(m: any) => (
                                    <>
                                      <span style={{ opacity: 0.8 }}>Switch to {m().providerID}/{m().modelID}?</span>
                                      <ctx.ui.Button size="small" variant="contrast" onClick={() => void switchAgentModel(agent, m())}>Switch</ctx.ui.Button>
                                    </>
                                  )}
                                </Show>
                                <ctx.ui.Button size="small" onClick={() => openForm(agent)}>Edit</ctx.ui.Button>
                              </div>
                            </div>
                          )
                        }}
                      </Show>
                    </div>
                    <div style={{ "padding-top": "2px", display: "flex", "flex-direction": "column", gap: "6px" }}>
                      <ctx.ui.Button size="small" onClick={() => openForm(agent)}>
                        Edit
                      </ctx.ui.Button>
                      <ctx.ui.Button size="small" variant="danger" onClick={() => void deleteAgent(agent)}>
                        Delete
                      </ctx.ui.Button>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </div>

        <div style={sectionStyle}>
          <div style={headingStyle}>Routing</div>
          <div style={labelStyle}>How subagents are picked, how the assistant works with them, and how their sessions are reused.</div>
          <div style={{ ...labelStyle, "margin-top": "4px" }}>Manager plans and verifies; Cowork works alongside the team; Split gives each agent its own subtask.</div>
          <div style={{ display: "grid", "grid-template-columns": "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", "margin-top": "10px", "align-items": "end" }}>
            <div>
            <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Routing mode</div>
              <ctx.ui.Select
                label="Routing mode"
                value={routing().mode ?? "suggest"}
                options={[
                  { value: "off", label: "Off (manual only)" },
                  { value: "suggest", label: "Suggest (you choose)" },
                  { value: "auto", label: "Auto (pick for me)" },
                ]}
                onChange={(value) => void setMode(value)}
              />
            </div>
            <div>
            <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Team style</div>
              <ctx.ui.Select
                label="Team style"
                value={teamModeValue(routing().management)}
                options={[
                  { value: "off", label: "Off (no team policy)" },
                  { value: "manager", label: "Manager (AI leads)" },
                  { value: "cowork", label: "Cowork (works alongside)" },
                  { value: "split", label: "Split (separate tasks)" },
                ]}
                onChange={(value) => void setManagement(value)}
              />
            </div>
            <div>
            <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Session reuse</div>
              <ctx.ui.Select
                label="Session reuse"
                value={sessionReuseValue(routing())}
                options={[
                  { value: "per-agent", label: "Reuse same session per agent" },
                  { value: "off", label: "New session each run" },
                ]}
                onChange={(value) => void setSessionReuse(value)}
              />
            </div>
            <div>
            <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Max parallel runs</div>
              <ctx.ui.Select
                label="Max parallel runs"
                value={String(routing().maxParallel ?? 2)}
                options={Array.from({ length: 16 }, (_, i) => ({ value: String(i + 1), label: i + 1 === 16 ? "16 (max)" : String(i + 1) }))}
                onChange={(value) => void setMaxParallelNow(value)}
              />
            </div>
            <div>
            <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Run timeout</div>
              <ctx.ui.Select
                label="Run timeout"
                value={String(routing().runTimeoutMs ?? 1800000)}
                options={timeoutOptions()}
                onChange={(value) => void setRunTimeout(value)}
              />
            </div>
            <div>
            <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Retry transient failures</div>
              <ctx.ui.Switch
                label="Retry once on quota/unavailable"
                checked={Boolean(routing().retryTransient)}
                onChange={(checked) => void setRetryTransient(checked)}
              />
            </div>
            <div>
              <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Finished sessions</div>
              <ctx.ui.Switch
                label="Keep finished sessions"
                checked={routing().keepSessions !== false}
                onChange={(checked) => void setKeepSessions(checked)}
              />
            </div>
          </div>
          <Show when={sessionReuseValue(routing()) === "off" && routing().keepSessions !== false}>
            <div style={{ ...labelStyle, "margin-top": "6px", color: "var(--danger, #d64545)" }}>
              New session every run, and finished sessions are kept — they will pile up in the sidebar. Per-agent reuse avoids this.
            </div>
          </Show>
          <div style={{ ...labelStyle, "margin-top": "6px" }}>Extra runs wait in queue until a slot frees. Runs start from chat with your team style.</div>
        </div>

        <div style={sectionStyle}>
          <div style={{ display: "flex", "align-items": "center", gap: "8px", "margin-bottom": "4px", "flex-wrap": "wrap" }}>
            <div style={headingStyle}>Recent runs</div>
            <span style={{ ...badgeStyle, ...stateColors("running") }}>{runningCount()} running</span>
            <span style={{ ...badgeStyle, ...stateColors("queued") }}>{queuedCount()} queued</span>
            <ctx.ui.Button size="small" onClick={() => void clearRuns()}>
              Clear finished runs
            </ctx.ui.Button>
          </div>
          <div style={labelStyle}>Live session status. Running tasks can be cancelled.</div>
          <Show when={runs().length > 0} fallback={<div style={{ opacity: 0.65, padding: "12px 0" }}>No runs yet.</div>}>
            <div style={{ "margin-top": "10px" }}>
              <For each={runs().slice(-12).reverse()}>
                {(run) => (
                  <div
                    style={{ ...rowStyle, cursor: run.sessionID ? "pointer" : "default" }}
                    title={run.sessionID ? `Open session ${run.sessionID}` : undefined}
                    onClick={() => openRunSession(run)}
                  >
                    <div style={{ flex: 1, "min-width": 0 }}>
                      <div style={{ display: "flex", gap: "8px", "align-items": "center", "flex-wrap": "wrap" }}>
                        <strong style={{ "font-size": "13px" }}>{run.agentName}</strong>
                        <span style={{ ...badgeStyle, ...stateColors(String(run.state ?? "")) }}>{stateLabel(String(run.state ?? ""))}</span>
                        <Show when={(run.attempt ?? 1) > 1}>
                          <span style={{ ...badgeStyle, ...stateColors("queued") }}>attempt {run.attempt}</span>
                        </Show>
                        <span style={{ opacity: 0.7, "font-size": "11px" }}>{runTiming(run)}</span>
                        <Show when={run.state === "queued"}>
                          <span style={{ opacity: 0.7, "font-size": "11px" }}>Queue #{queuePosition(run.runID)}</span>
                        </Show>
                      </div>
                      <div style={{ opacity: 0.82, "font-size": "12px", "margin-top": "4px" }}>
                        <span style={{ opacity: 0.62 }}>Model: </span>
                        {modelLabel(run.actualModel ?? run.model)}
                        <Show when={run.model && run.actualModel && !sameJson(run.model, run.actualModel)}>
                          <span style={{ color: "var(--danger, #d64545)", "margin-left": "6px" }}>configured {modelLabel(run.model)}</span>
                        </Show>
                      </div>
                      <div style={{ opacity: 0.78, "font-size": "12px", "margin-top": "4px" }}>{run.task}</div>
                      <div style={{ opacity: 0.7, "font-size": "12px", "margin-top": "3px", "white-space": "pre-wrap" }}>
                        {run.error
                          ? `Problem${failureLabel(run.failureKind) ? ` (${failureLabel(run.failureKind)})` : ""}: ${run.error}`
                          : run.state === "running"
                            ? (run.activity ? `Now: ${run.activity}` : run.summary ? `Working: ${run.summary}` : (run.phase ?? "Working..."))
                            : run.state === "queued"
                              ? "Waiting in queue"
                              : (run.summary || "Finished")}
                      </div>
                      <Show when={run.sessionID || run.groupID}>
                        <div style={{ opacity: 0.55, "font-size": "11px", "margin-top": "3px", "font-family": "ui-monospace, monospace" }}>
                          {run.sessionID ? `Session ${String(run.sessionID).slice(0, 22)}…` : ""}
                          {run.groupID ? ` · Team ${run.groupID}` : ""}
                        </div>
                      </Show>
                    </div>
                    <div style={{ "padding-top": "2px", display: "flex", "flex-direction": "column", gap: "6px" }}>
                      <Show when={run.sessionID}>
                        <ctx.ui.Button size="small" variant="contrast" onClick={() => openRunSession(run)}>
                          Open
                        </ctx.ui.Button>
                      </Show>
                      <Show when={run.state === "queued" || run.state === "running"}>
                        <ctx.ui.Button size="small" variant="danger" onClick={(e: any) => { e?.stopPropagation?.(); void cancel(run) }}>
                          Cancel
                        </ctx.ui.Button>
                      </Show>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </div>
      </div>
    </ctx.ui.Dialog>
  )
}


function AgentForm(props: {
  ctx: Context
  dialog: DialogHandle
  agent: Any | null
  onSaved: () => void
  onDelete?: () => void
}) {
  const ctx = props.ctx
  const rpc = () => client(ctx)
  const existing = props.agent

  const [name, setName] = createSignal(String(existing?.name ?? ""))
  const [description, setDescription] = createSignal(String(existing?.description ?? ""))
  const [role, setRole] = createSignal(String(existing?.role ?? "research"))
  const [providerID, setProviderID] = createSignal(String(existing?.model?.providerID ?? ""))
  const [modelID, setModelID] = createSignal(String(existing?.model?.modelID ?? ""))
  const [variant, setVariant] = createSignal(String(existing?.model?.variant ?? ""))
  const [instructions, setInstructions] = createSignal(String(existing?.instructions ?? ""))
  const [saving, setSaving] = createSignal(false)
  const [error, setError] = createSignal("")
  const [models, setModels] = createSignal<Any[]>([])
  const [modelsError, setModelsError] = createSignal("")
  const [modelQuery, setModelQuery] = createSignal("")
  const [modelPick, setModelPick] = createSignal(
    existing?.model?.providerID && existing?.model?.modelID
      ? `${existing.model.providerID}/${existing.model.modelID}`
      : "",
  )
  const [deniedSkills, setDeniedSkills] = createSignal<string[]>([...(existing?.capabilities?.deniedSkills ?? [])])
  const [deniedMcp, setDeniedMcp] = createSignal<string[]>([...(existing?.capabilities?.deniedMcp ?? [])])
  const [deniedPlugins, setDeniedPlugins] = createSignal<string[]>([...(existing?.capabilities?.deniedPlugins ?? [])])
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
    deniedPlugins: [...deniedPlugins()].sort(),
  })
  const isDirty = () =>
    JSON.stringify({
      name: name(),
      description: description(),
      role: role(),
      instructions: instructions(),
      providerID: providerID(),
      modelID: modelID(),
      variant: variant(),
      deniedSkills: [...deniedSkills()].sort(),
      deniedMcp: [...deniedMcp()].sort(),
      deniedPlugins: [...deniedPlugins()].sort(),
    }) !== initialSnapshot
  const guardedClose = async () => {
    if (!isDirty()) {
      props.dialog.close()
      return
    }
    const confirmed = await ctx.dialogs.confirm({
      title: "Discard changes?",
      description: "This subagent has unsaved changes. Discard them and close?",
      confirm: "Discard",
      danger: true,
    })
    if (confirmed) props.dialog.close()
  }

  const [catalogSkills, setCatalogSkills] = createSignal<Any[]>([])
  const [catalogMcp, setCatalogMcp] = createSignal<Any[]>([])
  const [catalogPlugins, setCatalogPlugins] = createSignal<Any[]>([])
  const [catalogError, setCatalogError] = createSignal("")
  const [capQuery, setCapQuery] = createSignal("")

  const normalizeModels = (list: Any[]) =>
    list
      .map((m: Any) => ({
        providerID: String(m.providerID ?? m.provider ?? ""),
        modelID: String(m.id ?? m.modelID ?? ""),
        name: String(m.name ?? m.id ?? m.modelID ?? ""),
        variants: Array.isArray(m.variants)
          ? m.variants.map((v: Any) => String(typeof v === "string" ? v : v?.id ?? "")).filter(Boolean)
          : [],
      }))
      .filter((m: Any) => m.providerID && m.modelID)
      .sort((a: Any, b: Any) => {
        const provider = a.providerID.localeCompare(b.providerID)
        return provider !== 0 ? provider : a.name.localeCompare(b.name)
      })

  const loadModels = async () => {
    try {
      const result: any = await (ctx.client as any).model?.list?.({})
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : []
      const normalized = normalizeModels(list)
      setModels(normalized)
      const val = providerID().trim() && modelID().trim() ? `${providerID().trim()}/${modelID().trim()}` : ""
      setModelPick(val)
      if (normalized.length === 0) setModelsError("No models were returned. You can enter a model manually below.")
    } catch (e) {
      setModelsError(message(e))
    }
  }

  const loadCatalog = async () => {
    try {
      const result: any = await rpc().catalogGet({})
      if (Array.isArray(result?.skills)) setCatalogSkills(result.skills)
      if (Array.isArray(result?.mcp)) setCatalogMcp(result.mcp)
      if (Array.isArray(result?.plugins)) {
        setCatalogPlugins(result.plugins.filter((plugin: Any) => !plugin.builtin))
      }
      if (Array.isArray(result?.models) && result.models.length > 0) {
        setModels(normalizeModels(result.models))
        const val = providerID().trim() && modelID().trim() ? `${providerID().trim()}/${modelID().trim()}` : ""
        setModelPick(val)
      } else {
        await loadModels()
      }
      if (result?.error) setCatalogError(String(result.error))
    } catch (e) {
      setCatalogError(message(e))
      await loadModels()
    }
  }

  onMount(() => { void loadCatalog() })

  const selectedModelInfo = createMemo(() => {
    const p = providerID().trim()
    const m = modelID().trim()
    if (!p || !m) return undefined
    return models().find((entry: Any) => entry.providerID === p && entry.modelID === m)
  })

  const variantOptions = createMemo(() => {
    const info = selectedModelInfo()
    const list: string[] = [...(info?.variants ?? [])]
    const current = variant().trim()
    if (current && !list.includes(current)) list.unshift(current)
    return list
  })

  const applyPreset = async () => {
    const preset = ROLE_PRESETS[role() as keyof typeof ROLE_PRESETS]
    if (!preset) return
    const hasContent = description().trim() !== "" || instructions().trim() !== ""
    const differs =
      description() !== preset.description || instructions() !== preset.instructions
    if (hasContent && differs) {
      const confirmed = await ctx.dialogs.confirm({
        title: "Apply role preset?",
        description: "This replaces the current description and rules with the role preset.",
        confirm: "Apply preset",
      })
      if (!confirmed) return
    }
    setDescription(preset.description)
    setInstructions(preset.instructions)
  }

  const toggleDenied = (setter: (value: string[]) => void, current: () => string[], key: string, allowed: boolean) => {
    const list = current()
    setter(allowed ? list.filter((entry) => entry !== key) : [...new Set([...list, key])])
  }

  const modelValue = () => {
    const p = providerID().trim()
    const m = modelID().trim()
    return p && m ? `${p}/${m}` : ""
  }

  const syncPick = (p: string, m: string) => {
    const val = p.trim() && m.trim() ? `${p.trim()}/${m.trim()}` : ""
    setModelPick(val)
  }

  const filteredModels = createMemo(() => {
    const q = modelQuery().trim().toLowerCase()
    const all = models()
    const filtered = q
      ? all.filter((m: Any) => `${m.providerID} ${m.modelID} ${m.name}`.toLowerCase().includes(q))
      : all
    const picked = modelPick()
    const head = picked ? filtered.filter((m: Any) => `${m.providerID}/${m.modelID}` === picked) : []
    const rest = picked ? filtered.filter((m: Any) => `${m.providerID}/${m.modelID}` !== picked) : filtered
    const out = [...head, ...rest].slice(0, 200)
    if (picked && !out.some((m: Any) => `${m.providerID}/${m.modelID}` === picked)) {
      const matches = !q || picked.toLowerCase().includes(q)
      if (matches) {
        const idx = picked.indexOf("/")
        const p = idx > 0 ? picked.slice(0, idx) : picked
        const m = idx > 0 ? picked.slice(idx + 1) : ""
        out.unshift({ providerID: p, modelID: m, name: m || picked, manual: true })
      }
    }
    return out
  })

  const pickModel = (value: string) => {
    setModelPick(value)
    if (!value) {
      setProviderID("")
      setModelID("")
      setVariant("")
      return
    }
    const idx = value.indexOf("/")
    if (idx <= 0) return
    const nextProvider = value.slice(0, idx)
    const nextModel = value.slice(idx + 1)
    setProviderID(nextProvider)
    setModelID(nextModel)
    const info = models().find((entry: Any) => entry.providerID === nextProvider && entry.modelID === nextModel)
    const variants: string[] = info?.variants ?? []
    const current = variant().trim()
    if (current && variants.length > 0 && !variants.includes(current)) setVariant("")
  }

  const save = async () => {
    const trimmedName = name().trim()
    if (!trimmedName) return setError("Name is required.")
    const trimmedProvider = providerID().trim()
    const trimmedModel = modelID().trim()
    if ((trimmedProvider && !trimmedModel) || (!trimmedProvider && trimmedModel)) {
      return setError("Enter both Provider ID and Model ID, or clear both to inherit the session model.")
    }

    const model =
      trimmedProvider && trimmedModel
        ? {
            providerID: providerID().trim(),
            modelID: modelID().trim(),
            ...(variant().trim() ? { variant: variant().trim() } : {}),
          }
        : null

    const now = new Date().toISOString()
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
        deniedPlugins: [...deniedPlugins()],
      },
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }

    setSaving(true)
    setError("")
    try {
      const result = await rpc().agentSave({ agent })
      if (!result?.ok) {
        setError(result?.error ?? "Could not save subagent.")
        return
      }
      props.dialog.close()
      props.onSaved()
      ctx.toast.show({ title: "Subagent saved", variant: "success" })
    } catch (cause) {
      setError(message(cause))
    } finally {
      setSaving(false)
    }
  }

  const capInputStyle = {
    width: "100%", padding: "8px", "border-radius": "6px",
    border: "1px solid rgba(128,128,128,0.35)", "background-color": "rgba(127,127,127,0.08)",
    color: "inherit", font: "inherit",
  } as const

  const filteredSkills = createMemo(() => {
    const q = capQuery().trim().toLowerCase()
    const all = catalogSkills()
    return q ? all.filter((s: Any) => `${s.id} ${s.name} ${s.description}`.toLowerCase().includes(q)) : all
  })
  const filteredMcp = createMemo(() => {
    const q = capQuery().trim().toLowerCase()
    const all = catalogMcp()
    return q ? all.filter((s: Any) => `${s.name} ${s.title} ${s.status}`.toLowerCase().includes(q)) : all
  })
  const filteredPlugins = createMemo(() => {
    const q = capQuery().trim().toLowerCase()
    const all = catalogPlugins()
    return q ? all.filter((s: Any) => `${s.id} ${s.status}`.toLowerCase().includes(q)) : all
  })

  const capabilityGroup = (title: string, hint: string, children: any) => (
    <div style={{ "margin-top": "10px" }}>
      <div style={{ "font-size": "13px", "font-weight": 600 }}>{title}</div>
      <div style={labelStyle}>{hint}</div>
      <div style={{ "margin-top": "6px", "max-height": "180px", overflow: "auto", border: "1px solid rgba(128,128,128,0.20)", "border-radius": "8px", padding: "8px 10px" }}>
        {children}
      </div>
    </div>
  )

  return (
    <ctx.ui.Dialog
      title={existing ? "Edit subagent" : "Add subagent"}
      size="large"
      footer={
        <div style={{ display: "flex", width: "100%", "align-items": "center", "justify-content": "space-between", gap: "8px", "flex-wrap": "wrap" }}>
          <div>
            <Show when={Boolean(existing && props.onDelete)}>
              <ctx.ui.Button variant="danger" onClick={() => props.onDelete?.()}>
                Delete subagent
              </ctx.ui.Button>
            </Show>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <ctx.ui.Button onClick={() => void guardedClose()}>Cancel</ctx.ui.Button>
            <ctx.ui.Button variant="contrast" busy={saving()} onClick={() => void save()}>
              Save
            </ctx.ui.Button>
          </div>
        </div>
      }
    >
      <div style={{ display: "flex", "flex-direction": "column", gap: "14px" }}>
        <Show when={error()}>
          <div style={{ color: "var(--danger, #d64545)", "font-size": "13px" }}>{error()}</div>
        </Show>

        <div>
          <div style={headingStyle}>Identity</div>
          <div style={{ display: "flex", "flex-direction": "column", gap: "10px", "margin-top": "8px" }}>
            <div>
              <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Name</div>
              <ctx.ui.TextInput label="Name" value={name()} onInput={setName} autofocus />
            </div>
            <div>
              <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Description</div>
              <ctx.ui.TextInput
                label="Description"
                placeholder="What this subagent is for (e.g. debug, design, docs)"
                value={description()}
                onInput={setDescription}
              />
            </div>
          </div>
        </div>

        <div>
          <div style={headingStyle}>Role &amp; rules</div>
          <Show when={ROLE_PRESETS[role() as keyof typeof ROLE_PRESETS]?.description}>
            <div style={labelStyle}>{ROLE_PRESETS[role() as keyof typeof ROLE_PRESETS]?.description}</div>
          </Show>
          <div style={{ display: "flex", gap: "10px", "align-items": "end", "flex-wrap": "wrap", "margin-top": "8px" }}>
            <div style={{ flex: "1 1 200px" }}>
              <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Role</div>
              <ctx.ui.Select
                label="Role"
                value={role()}
                options={ROLES.map((value) => ({ value, label: value }))}
                onChange={setRole}
              />
            </div>
            <ctx.ui.Button size="small" onClick={() => void applyPreset()}>
              Apply role preset
            </ctx.ui.Button>
          </div>
          <div style={{ ...labelStyle, "margin-top": "6px" }}>
            Role selects a preset and acts as a routing hint. The model follows the rules below.
          </div>
          <label style={{ display: "flex", "flex-direction": "column", gap: "4px", "font-size": "13px", "margin-top": "10px" }}>
            <span style={{ opacity: 0.75 }}>Rules — mandatory instructions for this subagent (system prompt)</span>
            <textarea
              value={instructions()}
              onInput={(event) => setInstructions(event.currentTarget.value)}
              rows={5}
              style={{
                width: "100%",
                resize: "vertical",
                padding: "8px",
                "border-radius": "6px",
                border: "1px solid rgba(128, 128, 128, 0.3)",
                "background-color": "rgba(127,127,127,0.05)",
                color: "inherit",
                font: "inherit",
              }}
            />
          </label>
        </div>

        <div>
          <div style={headingStyle}>Model &amp; variant</div>
          <div style={{ "font-size": "12px", opacity: 0.7 }}>
            Pick a model from your configured providers. If the model supports variants (low / medium / high …), pick one below — it is saved with the model and used for every run.
          </div>
          <div style={{ display: "flex", "flex-direction": "column", gap: "6px", "margin-top": "8px" }}>
            <input
              value={modelQuery()}
              onInput={(e) => setModelQuery(e.currentTarget.value)}
              placeholder="Filter models (gemini, deepseek, nemotron, ...)"
              style={capInputStyle}
            />
            <select
              value={modelPick()}
              onChange={(e) => pickModel(e.currentTarget.value)}
              size={8}
              style={{
                width: "100%",
                padding: "4px",
                "border-radius": "6px",
                border: "1px solid rgba(128,128,128,0.35)",
                "background-color": "rgba(127,127,127,0.08)",
                color: "inherit",
                font: "inherit",
                "min-height": "180px",
              }}
            >
              <option value="">Session default (inherit)</option>
              <For each={filteredModels()}>
                {(m: Any) => {
                  const val = `${m.providerID}/${m.modelID}`
                  const label = m.manual
                    ? `${m.providerID} / ${m.modelID} (manual entry)`
                    : `${m.providerID} / ${m.name}  (${m.modelID})`
                  return <option value={val}>{label}</option>
                }}
              </For>
            </select>
            <div style={{ "font-size": "12px", opacity: 0.75 }}>
              Selected model: <strong>{modelValue() || "Session default (inherit)"}</strong>
              {selectedModelInfo()?.name ? <> · {selectedModelInfo()!.name}</> : null}
              {" · "}
              {models().length ? `${filteredModels().length}/${models().length} shown` : (modelsError() ? "Model list unavailable" : "Loading models...")}
            </div>
            <Show when={modelsError()}>
              <div style={{ "font-size": "12px", color: "var(--danger, #d64545)" }}>{modelsError()}</div>
            </Show>

            <Show
              when={variantOptions().length > 0}
              fallback={<div style={{ ...labelStyle, "margin-top": "4px" }}>This model has no variants. Variant appears automatically for models that support it.</div>}
            >
              <div style={{ "margin-top": "4px" }}>
                <div style={{ ...labelStyle, "font-weight": 600, "margin-bottom": "4px" }}>Variant</div>
                <ctx.ui.Select
                  label="Variant"
                  value={variant()}
                  options={[
                    { value: "", label: "Model default" },
                    ...variantOptions().map((entry) => ({ value: entry, label: entry })),
                  ]}
                  onChange={(value) => setVariant(value)}
                />
              </div>
            </Show>
            <div style={{ "font-size": "12px", opacity: 0.75 }}>
              Will run: <strong>{modelLabel(modelValue() ? { providerID: providerID().trim(), modelID: modelID().trim(), ...(variant().trim() ? { variant: variant().trim() } : {}) } : null)}</strong>
            </div>
          </div>

          <details style={{ "margin-top": "8px" }}>
            <summary style={{ cursor: "pointer", "font-size": "13px", opacity: 0.75 }}>Manual model entry (fallback)</summary>
            <div style={{ ...labelStyle, "margin-top": "8px" }}>
              Use this only if your model does not appear in the list. The selected model above updates from these fields.
            </div>
            <div style={{ display: "flex", gap: "10px", "flex-wrap": "wrap", "margin-top": "8px" }}>
              <div style={{ flex: 1, "min-width": "160px" }}>
                <ctx.ui.TextInput
                  label="Provider ID"
                  placeholder="providerID"
                  value={providerID()}
                  onInput={(v) => { setProviderID(v); syncPick(v, modelID()) }}
                />
              </div>
              <div style={{ flex: 1, "min-width": "160px" }}>
                <ctx.ui.TextInput
                  label="Model ID"
                  placeholder="modelID"
                  value={modelID()}
                  onInput={(v) => { setModelID(v); syncPick(providerID(), v) }}
                />
              </div>
              <div style={{ width: "150px" }}>
                <ctx.ui.TextInput label="Variant" placeholder="optional" value={variant()} onInput={setVariant} />
              </div>
            </div>
          </details>
        </div>

        <div>
          <div style={headingStyle}>Capabilities</div>
          <div style={labelStyle}>Checked items are available to this subagent. Uncheck to block it for this agent only — other agents and the main session are unaffected.</div>
          <input
            value={capQuery()}
            onInput={(e) => setCapQuery(e.currentTarget.value)}
            placeholder="Filter skills, MCP servers, plugins…"
            style={{ ...capInputStyle, "margin-top": "8px" }}
          />
          <Show when={catalogError()}>
            <div style={{ "font-size": "12px", color: "var(--danger, #d64545)", "margin-top": "6px" }}>Catalog: {catalogError()}</div>
          </Show>

          {capabilityGroup("Skills", "Installed skills this subagent may load.", (
            <Show when={filteredSkills().length > 0} fallback={<div style={labelStyle}>No skills found.</div>}>
              <For each={filteredSkills()}>
                {(skill: Any) => (
                  <label style={{ display: "flex", gap: "8px", "align-items": "flex-start", padding: "4px 0", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={!deniedSkills().includes(skill.id)}
                      onChange={(e) => toggleDenied(setDeniedSkills, deniedSkills, skill.id, e.currentTarget.checked)}
                      style={{ "margin-top": "2px" }}
                    />
                    <span>
                      <strong style={{ "font-size": "13px" }}>{skill.name || skill.id}</strong>
                      <span style={{ opacity: 0.55, "font-size": "11px", "margin-left": "6px", "font-family": "ui-monospace, monospace" }}>{skill.id}</span>
                      <Show when={skill.description}>
                        <div style={{ opacity: 0.65, "font-size": "12px" }}>{String(skill.description).slice(0, 140)}</div>
                      </Show>
                    </span>
                  </label>
                )}
              </For>
            </Show>
          ))}

          {capabilityGroup("MCP servers", "Installed MCP servers this subagent may use.", (
            <Show when={filteredMcp().length > 0} fallback={<div style={labelStyle}>No MCP servers found.</div>}>
              <For each={filteredMcp()}>
                {(server: Any) => (
                  <label style={{ display: "flex", gap: "8px", "align-items": "center", padding: "4px 0", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={!deniedMcp().includes(server.name)}
                      onChange={(e) => toggleDenied(setDeniedMcp, deniedMcp, server.name, e.currentTarget.checked)}
                    />
                    <span style={{ "font-size": "13px" }}>
                      <strong>{server.title || server.name}</strong>
                      <span style={{ opacity: 0.55, "font-size": "11px", "margin-left": "6px", "font-family": "ui-monospace, monospace" }}>{server.name}</span>
                      <span style={{ opacity: 0.6, "font-size": "11px", "margin-left": "6px" }}>{server.status}</span>
                    </span>
                  </label>
                )}
              </For>
            </Show>
          ))}

          {capabilityGroup("Plugins", "Installed (non-built-in) plugins this subagent may use.", (
            <Show when={filteredPlugins().length > 0} fallback={<div style={labelStyle}>No installed plugins found.</div>}>
              <For each={filteredPlugins()}>
                {(plugin: Any) => (
                  <label style={{ display: "flex", gap: "8px", "align-items": "center", padding: "4px 0", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={!deniedPlugins().includes(plugin.id)}
                      onChange={(e) => toggleDenied(setDeniedPlugins, deniedPlugins, plugin.id, e.currentTarget.checked)}
                    />
                    <span style={{ "font-size": "13px", "font-family": "ui-monospace, monospace" }}>{plugin.id}</span>
                    <span style={{ opacity: 0.6, "font-size": "11px" }}>{plugin.status}</span>
                  </label>
                )}
              </For>
            </Show>
          ))}
        </div>
      </div>
    </ctx.ui.Dialog>
  )
}

export default {
  setup(ctx: Context) {
    const [active, setActive] = createSignal(0)
    const [attention, setAttention] = createSignal(0)
    const [management, setManagement] = createSignal("manager")

    const loadManagement = async () => {
      try {
        const result = await client(ctx).configGet({})
        setManagement(teamModeValue(result?.config?.routing?.management))
      } catch {
        // The server plugin may still be starting.
      }
    }

    const setTeamMode = async (value: string) => {
      const previous = management()
      setManagement(value)
      try {
        const result = await client(ctx).routingSet({ management: value })
        if (!result?.ok) throw new Error(result?.error ?? "Could not update team style.")
      } catch (cause) {
        setManagement(previous)
        try {
          ctx.toast.show({ title: "Could not update team style", description: message(cause), variant: "error" })
        } catch {
          // Toast failures are cosmetic.
        }
      }
    }

    const tick = async () => {
      try {
        const result = await client(ctx).runList({})
        const list: Any[] = result?.runs ?? []
        setActive(list.filter((run) => run.state === "running" || run.state === "queued").length)
        const bad = new Set(
          list
            .filter((run) => run.state === "failed" && ["rate_limit", "model_unavailable", "model_not_found"].includes(String(run.failureKind ?? "")))
            .map((run) => String(run.agentID ?? "")),
        )
        setAttention(bad.size)
      } catch {
        // The server plugin may still be starting.
      }
    }

    void tick()
    void loadManagement()
    const timer = setInterval(() => void tick(), 5000)
    let offConfig = () => undefined as void
    try {
      offConfig = client(ctx).events.on("configChanged", () => void loadManagement())
    } catch {
      // Older GUI hosts may not expose plugin events; the pill still works.
    }

    const open = () => openManager(ctx)

    ctx.add(Command, () => ({
      id: "manage",
      title: "Subagents: Manage",
      description: "Configure model-assigned subagents and route work to them.",
      keywords: "agents delegation subagents",
      slash: { name: "subagents" },
      run: open,
    }))

    ctx.add(TitlebarItem, () => ({
      id: "subagents",
      label: active() > 0 ? `Subagents ${active()}` : attention() > 0 ? `Subagents !` : "Subagents",
      title: attention() > 0 ? "Subagents (model issue detected)" : "Manage subagents",
      icon: "task" as const,
      run: open,
    }))

    try {
      ctx.add(ComposerPill, () => ({
        id: "team-mode",
        order: 20,
        show: () => ({
          label: `Team: ${teamModeLabel(management())}`,
          icon: "task" as const,
          title: "Subagent team mode",
          rows: [
            ...TEAM_MODES.map((mode) => ({
              id: mode.value,
              label: mode.label,
              detail: mode.detail,
              ...(management() === mode.value
                ? { icon: "check" as const, tone: "success" as const }
                : {}),
              run: () => void setTeamMode(mode.value),
            })),
            { id: "manage", label: "Manage subagents…", detail: "Open the manager", run: open },
          ],
        }),
      }))
    } catch {
      // Older GUI hosts have no composer pill slot; the manager still works.
    }

    return () => {
      offConfig()
      clearInterval(timer)
    }
  },
}
