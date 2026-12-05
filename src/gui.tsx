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

const TEAM_MODES = [
  { value: "off", label: "Off", detail: "No team policy; agents run only when you ask." },
  { value: "manager", label: "Manager", detail: "AI plans, delegates and reviews the team." },
  { value: "cowork", label: "Cowork", detail: "AI works alongside the agents on the same project." },
  { value: "split", label: "Split", detail: "Every agent gets its own independent subtask." },
] as const

function teamModeValue(value: unknown) {
  return TEAM_MODES.some((mode) => mode.value === value) ? String(value) : "manager"
}

function teamModeLabel(value: unknown) {
  const current = teamModeValue(value)
  return TEAM_MODES.find((mode) => mode.value === current)?.label ?? "Manager"
}

const ROLES = ["research", "debug", "code-review", "testing", "custom"] as const

const rowStyle = {
  display: "flex",
  "align-items": "flex-start",
  gap: "12px",
  padding: "10px 0",
  "border-bottom": "1px solid rgba(128, 128, 128, 0.16)",
} as const

const sectionStyle = {
  padding: "12px 0",
  "border-top": "1px solid rgba(128, 128, 128, 0.16)",
} as const

const labelStyle = {
  "font-size": "12px",
  opacity: 0.72,
} as const

function modelLabel(model: Any | null | undefined) {
  if (!model) return "Session default model"
  const base = `${model.providerID}/${model.modelID}`
  return model.variant ? `${base} (${model.variant})` : base
}

function slugify(value: string) {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
  return slug.length > 0 ? slug : "agent"
}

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

function sessionReuseValue(routing: Any) {
  if (routing?.sessionReuse === "off" || routing?.sessionReuse === "per-agent") return routing.sessionReuse
  return routing?.keepSessions === false ? "off" : "per-agent"
}

function stateLabel(state: string) {
  if (state === "running") return "Running"
  if (state === "queued") return "Queued"
  if (state === "done") return "Done"
  if (state === "error") return "Error"
  if (state === "cancelled") return "Cancelled"
  return state || "Unknown"
}

function Manager(props: { ctx: Context; dialog: DialogHandle }) {
  const ctx = props.ctx
  const rpc = () => client(ctx)

  const [config, setConfig] = createSignal<Any | undefined>(undefined)
  const [runs, setRuns] = createSignal<Any[]>([])
  const [error, setError] = createSignal("")
  const [task, setTask] = createSignal("")
  const [selected, setSelected] = createSignal<string[]>([])
  const [busy, setBusy] = createSignal(false)
  const [maxParallel, setMaxParallel] = createSignal("")
  const [maxTouched, setMaxTouched] = createSignal(false)
  const [suggestion, setSuggestion] = createSignal<{ id?: string; name?: string; reason?: string } | null>(null)
  const [models, setModels] = createSignal<Any[]>([])

  const agents = createMemo<Any[]>(() => config()?.agents ?? [])
  const enabledAgents = createMemo<Any[]>(() => agents().filter((agent) => agent.enabled))
  const routing = createMemo<Any>(
    () => config()?.routing ?? { mode: "suggest", maxParallel: 2, sessionReuse: "per-agent", management: "manager" },
  )
  const chosen = createMemo(() => selected().filter((id) => enabledAgents().some((a) => a.id === id)))

  const refresh = async () => {
    try {
      const [nextConfig, nextRuns] = await Promise.all([rpc().configGet({}), rpc().runList({})])
      if (nextConfig?.config) {
        setConfig(nextConfig.config)
        if (!maxTouched()) setMaxParallel(String(nextConfig.config.routing?.maxParallel ?? 2))
      }
      if (nextConfig?.error) setError(nextConfig.error)
      else setError("")
      if (nextRuns?.runs) setRuns(nextRuns.runs)
    } catch (cause) {
      setError(message(cause))
    }
  }

  const loadModels = async () => {
    try {
      const result: any = await (ctx.client as any).model?.list?.({})
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : []
      setModels(list.map((m: Any) => ({
        providerID: String(m.providerID ?? m.provider ?? ""),
        modelID: String(m.id ?? m.modelID ?? ""),
        name: String(m.name ?? m.id ?? m.modelID ?? ""),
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
      await refresh()
    } catch (cause) {
      toast("Could not update subagent", message(cause), "error")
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
                const confirmed = await ctx.dialogs.confirm({
                  title: "Delete subagent",
                  description: `Delete "${agent.name}"? This cannot be undone.`,
                  confirm: "Delete",
                  danger: true,
                })
                if (!confirmed) return
                try {
                  const result = await rpc().agentDelete({ id: agent.id })
                  if (!result?.ok) return toast("Could not delete subagent", result?.error, "error")
                  dialog.close()
                  await refresh()
                } catch (cause) {
                  toast("Could not delete subagent", message(cause), "error")
                }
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

  const saveMax = async () => {
    const raw = maxParallel().trim()
    if (!raw) return
    const value = Number.parseInt(raw, 10)
    if (!Number.isFinite(value)) {
      toast("Max parallel must be a number", "Use a value from 1 to 16.", "error")
      setMaxParallel(String(routing().maxParallel ?? 2))
      return
    }
    const next = Math.max(1, Math.min(16, value))
    setMaxParallel(String(next))
    try {
      const result = await rpc().routingSet({ maxParallel: next })
      if (!result?.ok) return toast("Could not update routing", result?.error, "error")
      setMaxTouched(false)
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

  const toggleSelected = (id: string, checked: boolean) => {
    setSelected((current) => (checked ? [...new Set([...current, id])] : current.filter((item) => item !== id)))
  }

  const currentSessionID = () => {
    try {
      const mounted = (ctx.sessions as any)?.current?.()
      if (mounted?.id) return String(mounted.id)
      const screen = (ctx.screen as any)?.current?.()
      if (screen?.session?.id) return String(screen.session.id)
    } catch {}
    return undefined
  }

  const run = async (auto: boolean) => {
    const text = task().trim()
    if (!text) return
    if (!auto && chosen().length === 0) {
      toast("Choose a subagent", "Select at least one enabled subagent, or use Auto-route.", "error")
      return
    }
    setBusy(true)
    try {
      const parentSessionID = currentSessionID()
      const result = await rpc().runStart({
        task: text,
        agentIDs: auto ? [] : chosen(),
        mode: auto ? "auto" : "manual",
        ...(parentSessionID ? { parentSessionID } : {}),
      })
      if (!result?.ok) return toast("Could not start run", result?.error, "error")
      toast(`Started ${result.runs?.length ?? 0} run${(result.runs?.length ?? 0) === 1 ? "" : "s"}`, undefined, "success")
      setTask("")
      setSuggestion(null)
      await refresh()
    } catch (cause) {
      toast("Could not start run", message(cause), "error")
    } finally {
      setBusy(false)
    }
  }

  const suggest = async () => {
    const text = task().trim()
    if (!text) return
    try {
      const result = await rpc().routeSuggest({ task: text })
      if (!result?.ok) return toast("Could not route task", result?.error, "error")
      const match = agents().find((agent) => agent.id === result.suggested)
      if (match?.enabled) {
        setSelected([match.id])
        setSuggestion({ id: match.id, name: match.name, reason: "Selected below. You can change it before running." })
      } else if (match) {
        setSuggestion({ id: match.id, name: match.name, reason: "This subagent is currently off. Turn it on before running." })
      } else {
        setSuggestion({ reason: "No matching subagent found. Try different keywords or choose one manually." })
      }
    } catch (cause) {
      toast("Could not route task", message(cause), "error")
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
      description: "Remove finished runs from this list? Running tasks will stay.",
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

  const canAutoRoute = () => Boolean(task().trim()) && routing().mode !== "off" && enabledAgents().length > 0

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
      <div style={{ display: "flex", "flex-direction": "column", gap: "4px" }}>
        <Show when={error()}>
          <div style={{ color: "var(--danger, #d64545)", "font-size": "13px", padding: "8px 0" }}>{error()}</div>
        </Show>

        <div style={{ display: "flex", "align-items": "center", gap: "10px", "flex-wrap": "wrap", padding: "4px 0 10px 0" }}>
          <ctx.ui.Button variant="contrast" icon="plus" onClick={() => openForm(null)}>
            Add subagent
          </ctx.ui.Button>
          <ctx.ui.Button icon="refresh" onClick={() => void refresh()}>
            Refresh
          </ctx.ui.Button>
          <span style={{ opacity: 0.65, "font-size": "13px" }}>
            {agents().length} total · {enabledAgents().length} enabled
          </span>
        </div>

        <div style={sectionStyle}>
          <div style={{ "font-weight": 600, "margin-bottom": "4px" }}>Agents</div>
          <div style={labelStyle}>Turn an agent on to make it available. Use Edit to change its model or instructions.</div>
          <Show
            when={agents().length > 0}
            fallback={<div style={{ opacity: 0.65, padding: "12px 0" }}>No subagents yet. Add one to get started.</div>}
          >
            <div style={{ "margin-top": "6px" }}>
              <For each={agents()}>
                {(agent) => (
                  <div style={rowStyle}>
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
                        <span style={{ "font-weight": 600 }}>{agent.name}</span>
                        <span style={{ ...labelStyle, opacity: agent.enabled ? 0.75 : 0.5 }}>
                          {agent.enabled ? "Enabled" : "Off"}
                        </span>
                      </div>
                      <div style={{ opacity: 0.68, "font-size": "12px", "margin-top": "3px" }}>
                        {agent.role} · {modelLabel(agent.model)}
                      </div>
                      <Show when={agent.description}>
                        <div style={{ opacity: 0.6, "font-size": "12px", "margin-top": "2px" }}>{agent.description}</div>
                      </Show>
                      <Show when={lastModelFailure(agent.id)}>
                        {(run: any) => {
                          const suggested = suggestFreeModel(agent.model ?? {})
                          return (
                            <div style={{ "margin-top": "6px", padding: "6px 8px", "border-radius": "6px", border: "1px solid rgba(214,69,69,0.35)", "background-color": "rgba(214,69,69,0.08)", "font-size": "12px" }}>
                              <div style={{ color: "var(--danger, #d64545)" }}>
                                Model issue ({run().failureKind}): {(run().error || "run failed").slice(0, 140)}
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
                    <div style={{ "padding-top": "2px" }}>
                      <ctx.ui.Button size="small" onClick={() => openForm(agent)}>
                        Edit
                      </ctx.ui.Button>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </div>

        <div style={sectionStyle}>
          <div style={{ "font-weight": 600, "margin-bottom": "4px" }}>Routing</div>
          <div style={labelStyle}>How subagents are picked, how the assistant works with them, and how their sessions are reused.</div>
          <div style={{ ...labelStyle, "margin-top": "4px" }}>Manager plans and verifies; Cowork works alongside the team; Split gives each agent its own subtask.</div>
          <div style={{ display: "grid", "grid-template-columns": "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", "margin-top": "10px", "align-items": "end" }}>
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
            <ctx.ui.Select
              label="Session reuse"
              value={sessionReuseValue(routing())}
              options={[
                { value: "per-agent", label: "Reuse same session per agent" },
                { value: "off", label: "New session each run" },
              ]}
              onChange={(value) => void setSessionReuse(value)}
            />
            <label style={{ display: "flex", "flex-direction": "column", gap: "4px", "font-size": "13px" }}>
              <span style={{ opacity: 0.75 }}>Max parallel runs</span>
              <input
                type="number"
                min="1"
                max="16"
                value={maxParallel()}
                onInput={(e) => { setMaxTouched(true); setMaxParallel(e.currentTarget.value) }}
                onBlur={() => { if (maxTouched()) void saveMax() }}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void saveMax() } }}
                style={{
                  width: "100%",
                  padding: "8px",
                  "border-radius": "6px",
                  border: "1px solid rgba(128,128,128,0.35)",
                  "background-color": "rgba(127,127,127,0.08)",
                  color: "inherit",
                  font: "inherit",
                }}
              />
              <span style={labelStyle}>Applies when you leave the field. 1 to 16.</span>
            </label>
          </div>
        </div>

        <div style={sectionStyle}>
          <div style={{ "font-weight": 600, "margin-bottom": "4px" }}>Run a task</div>
          <div style={labelStyle}>Write the task, then either pick agents yourself or let routing choose.</div>
          <div style={{ "margin-top": "10px" }}>
            <ctx.ui.TextInput
              label="Task"
              placeholder="Describe what you want done"
              value={task()}
              onInput={(value) => { setTask(value); setSuggestion(null) }}
            />
          </div>

          <div style={{ "margin-top": "12px" }}>
            <div style={{ "font-size": "13px", "font-weight": 600, "margin-bottom": "6px" }}>Choose subagents (for manual run)</div>
            <Show when={enabledAgents().length > 0} fallback={<div style={labelStyle}>No enabled subagents. Turn one on above first.</div>}>
              <div style={{ display: "flex", "flex-wrap": "wrap", gap: "8px 14px" }}>
                <For each={enabledAgents()}>
                  {(agent) => (
                    <label style={{ display: "inline-flex", "align-items": "center", gap: "8px", "font-size": "13px", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={chosen().includes(agent.id)}
                        onChange={(e) => toggleSelected(agent.id, e.currentTarget.checked)}
                        style={{ width: "15px", height: "15px" }}
                      />
                      <span>{agent.name}</span>
                    </label>
                  )}
                </For>
              </div>
            </Show>
            <Show when={suggestion()}>
              {(item: () => { id?: string; name?: string; reason?: string }) => (
                <div style={{ "margin-top": "8px", "font-size": "12px", opacity: 0.8 }}>
                  <Show when={item().name} fallback={<span>{item().reason}</span>}>
                    <span>Suggested: <strong>{item().name}</strong>. {item().reason}</span>
                  </Show>
                </div>
              )}
            </Show>
          </div>

          <div style={{ display: "flex", gap: "8px", "flex-wrap": "wrap", "margin-top": "12px", "align-items": "center" }}>
            <ctx.ui.Button
              variant="contrast"
              disabled={!task().trim() || chosen().length === 0}
              busy={busy()}
              onClick={() => void run(false)}
            >
              Run selected
            </ctx.ui.Button>
            <ctx.ui.Button disabled={!canAutoRoute()} busy={busy()} onClick={() => void run(true)}>
              Auto-route
            </ctx.ui.Button>
            <ctx.ui.Button disabled={!task().trim() || enabledAgents().length === 0} onClick={() => void suggest()}>
              Suggest
            </ctx.ui.Button>
            <Show when={routing().mode === "off"}>
              <span style={labelStyle}>Auto-route is off in Routing mode.</span>
            </Show>
          </div>
        </div>

        <div style={sectionStyle}>
          <div style={{ display: "flex", "align-items": "center", gap: "8px", "margin-bottom": "4px", "flex-wrap": "wrap" }}>
            <div style={{ "font-weight": 600 }}>Recent runs</div>
            <ctx.ui.Button size="small" onClick={() => void clearRuns()}>
              Clear finished runs
            </ctx.ui.Button>
          </div>
          <div style={labelStyle}>See what each subagent is doing. Running tasks can be cancelled.</div>
          <Show when={runs().length > 0} fallback={<div style={{ opacity: 0.65, padding: "12px 0" }}>No runs yet.</div>}>
            <div style={{ "margin-top": "6px" }}>
              <For each={runs().slice(-12).reverse()}>
                {(run) => (
                  <div style={rowStyle}>
                    <div style={{ flex: 1, "min-width": 0 }}>
                      <div style={{ display: "flex", gap: "8px", "align-items": "center", "flex-wrap": "wrap" }}>
                        <strong style={{ "font-size": "13px" }}>{run.agentName}</strong>
                        <span style={{
                          padding: "1px 8px",
                          "border-radius": "999px",
                          "font-size": "11px",
                          border: "1px solid rgba(128,128,128,0.28)",
                          background: run.state === "running" ? "rgba(127,127,127,0.12)" : "transparent",
                          opacity: run.state === "running" || run.state === "queued" ? 1 : 0.72,
                        }}>{stateLabel(String(run.state ?? ""))}</span>
                        <span style={{ opacity: 0.58, "font-size": "11px" }}>{modelLabel(run.model)}</span>
                      </div>
                      <div style={{ opacity: 0.78, "font-size": "12px", "margin-top": "4px" }}>
                        {run.task}
                      </div>
                      <div style={{ opacity: 0.66, "font-size": "12px", "margin-top": "3px", "white-space": "pre-wrap" }}>
                        {run.error
                          ? `Problem: ${run.error}`
                          : run.state === "running"
                            ? (run.summary ? `Working: ${run.summary}` : "Working...")
                            : run.state === "queued"
                              ? "Waiting in queue"
                              : (run.summary || "Finished")}
                      </div>
                    </div>
                    <Show when={run.state === "queued" || run.state === "running"}>
                      <div style={{ "padding-top": "2px" }}>
                        <ctx.ui.Button size="small" variant="danger" onClick={() => void cancel(run)}>
                          Cancel
                        </ctx.ui.Button>
                      </div>
                    </Show>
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
  const [keywords, setKeywords] = createSignal<string>((Array.isArray(existing?.keywords) ? existing.keywords : []).join(", "))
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

  const loadModels = async () => {
    try {
      const result: any = await (ctx.client as any).model?.list?.({})
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : []
      const normalized = list
        .map((m: Any) => ({
          providerID: String(m.providerID ?? m.provider ?? ""),
          modelID: String(m.id ?? m.modelID ?? ""),
          name: String(m.name ?? m.id ?? m.modelID ?? ""),
        }))
        .filter((m: Any) => m.providerID && m.modelID)
        .sort((a: Any, b: Any) => {
          const p = a.providerID.localeCompare(b.providerID)
          return p !== 0 ? p : a.name.localeCompare(b.name)
        })
      setModels(normalized)
      const val = providerID().trim() && modelID().trim() ? `${providerID().trim()}/${modelID().trim()}` : ""
      setModelPick(val)
      if (normalized.length === 0) setModelsError("No models were returned. You can enter a model manually below.")
    } catch (e) {
      setModelsError(message(e))
    }
  }

  onMount(() => { void loadModels() })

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
      return
    }
    const idx = value.indexOf("/")
    if (idx <= 0) return
    setProviderID(value.slice(0, idx))
    setModelID(value.slice(idx + 1))
  }

  const save = async () => {
    const trimmedName = name().trim()
    if (!trimmedName) return setError("Name is required.")

    const model =
      providerID().trim() && modelID().trim()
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
      keywords: keywords()
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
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
            <ctx.ui.Button onClick={props.dialog.close}>Cancel</ctx.ui.Button>
            <ctx.ui.Button variant="contrast" busy={saving()} onClick={() => void save()}>
              Save
            </ctx.ui.Button>
          </div>
        </div>
      }
    >
      <div style={{ display: "flex", "flex-direction": "column", gap: "10px" }}>
        <Show when={error()}>
          <div style={{ color: "var(--danger, #d64545)", "font-size": "13px" }}>{error()}</div>
        </Show>
        <ctx.ui.TextInput label="Name" value={name()} onInput={setName} autofocus />
        <ctx.ui.TextInput
          label="Description"
          placeholder="What this subagent is for (e.g. debug, design, docs)"
          value={description()}
          onInput={setDescription}
        />
        <ctx.ui.Select
          label="Role"
          value={role()}
          options={ROLES.map((value) => ({ value, label: value }))}
          onChange={setRole}
        />

        <div style={{ display: "flex", "flex-direction": "column", gap: "6px" }}>
          <div style={{ "font-size": "13px", "font-weight": 600 }}>Model</div>
          <div style={{ "font-size": "12px", opacity: 0.7 }}>
            Pick a model from your configured providers (like OpenCode model picker).
          </div>
          <input
            value={modelQuery()}
            onInput={(e) => setModelQuery(e.currentTarget.value)}
            placeholder="Filter models (gemini, deepseek, nemotron, ...)"
            style={{
              width: "100%", padding: "8px", "border-radius": "6px",
              border: "1px solid rgba(128,128,128,0.35)", "background-color": "rgba(127,127,127,0.08)",
              color: "inherit", font: "inherit",
            }}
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
            Selected: <strong>{modelValue() || "Session default (inherit)"}</strong>
            {" · "}
            {models().length ? `${filteredModels().length}/${models().length} shown` : (modelsError() ? "Model list unavailable" : "Loading models...")}
          </div>
          <Show when={modelsError()}>
            <div style={{ "font-size": "12px", color: "var(--danger, #d64545)" }}>{modelsError()}</div>
          </Show>
        </div>

        <details>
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
            <div style={{ width: "130px" }}>
              <ctx.ui.TextInput label="Variant" placeholder="optional" value={variant()} onInput={setVariant} />
            </div>
          </div>
        </details>

        <label style={{ display: "flex", "flex-direction": "column", gap: "4px", "font-size": "13px" }}>
          <span style={{ opacity: 0.75 }}>Instructions / rules for this subagent</span>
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
              background: "transparent",
              color: "inherit",
              font: "inherit",
            }}
          />
        </label>
        <ctx.ui.TextInput
          label="Keywords (routing hints)"
          placeholder="comma separated, e.g. debug, error, stacktrace"
          value={keywords()}
          onInput={setKeywords}
        />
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
