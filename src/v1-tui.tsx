/** @jsxImportSource @opentui/solid */
import { ConfigStore } from "./config/store.js"
import { createAgent, createEmptyConfig } from "./config/defaults.js"
import { mergeAgent, parseAgent, parseConfig } from "./config/validate.js"
import { agentIDFor, modelLabel, type RunRecord, type SubagentConfig, type SubagentsConfig } from "./config/types.js"
import { suggestRoute } from "./core/router.js"
import { V1Bridge } from "./v1-bridge.js"

function shortModel(model: { providerID: string; modelID: string } | null) {
  if (!model) return "no model"
  return `${model.providerID}/${model.modelID}`
}

function fmtRun(r: RunRecord) {
  const d = r.state === "completed" ? (r.summary ?? "done") : r.state === "failed" ? (r.error ?? "failed") : r.state
  return `${r.agentName} [${shortModel(r.model)}] ${r.state}: ${d}`
}

async function tui(api: any, _options: any, _meta: any) {
  const directory = api?.state?.path?.directory ?? api?.directory ?? process.cwd()
  const store = new ConfigStore(directory, undefined)
  let config: SubagentsConfig = createEmptyConfig()
  let configExists = false
  let runs: RunRecord[] = []

  const refresh = async () => {
    try { const l = await store.load(); config = l.config; configExists = l.exists } catch {}
    try {
      const bridge = new V1Bridge(directory, async () => ({}))
      const st = await bridge.readState()
      if (st?.runs) runs = st.runs
      if (st?.config) { config = st.config; configExists = st.configExists }
    } catch {}
  }
  await refresh()
  try { await store.watch(async () => { await refresh() }) } catch {}

  const toast = (message: string, variant: "info"|"success"|"warning"|"error" = "info", title = "Subagents") => {
    try { api.ui.toast({ title, message, variant }) } catch {}
  }

  const openDialog = (render: () => any, onClose?: () => void) => {
    api.ui.dialog.replace(render, onClose)
  }

  const promptText = (title: string, value = "", placeholder = "") => new Promise<string | null>((resolve) => {
    openDialog(() => (
      <api.ui.DialogPrompt
        title={title}
        value={value}
        placeholder={placeholder}
        onConfirm={(v: string) => { api.ui.dialog.clear(); resolve(v) }}
        onCancel={() => { api.ui.dialog.clear(); resolve(null) }}
      />
    ))
  })

  const confirm = (title: string, message: string) => new Promise<boolean>((resolve) => {
    openDialog(() => (
      <api.ui.DialogConfirm
        title={title}
        message={message}
        onConfirm={() => { api.ui.dialog.clear(); resolve(true) }}
        onCancel={() => { api.ui.dialog.clear(); resolve(false) }}
      />
    ))
  })

  const saveConfig = async (next: SubagentsConfig) => {
    const parsed = parseConfig(next)
    const saved = await store.save(parsed)
    config = saved.config
    configExists = saved.exists
    toast("Configuration saved.", "success")
  }

  const select = (title: string, options: any[], onSelect: (opt: any) => void | Promise<void>, placeholder = "Search") => {
    openDialog(() => (
      <api.ui.DialogSelect
        title={title}
        placeholder={placeholder}
        options={options}
        onSelect={async (opt: any) => { await onSelect(opt) }}
      />
    ))
  }

  const editAgent = async (agent?: SubagentConfig) => {
    const base = agent ?? createAgent({ id: `agent_${Date.now().toString(36)}`, name: `Subagent ${config.agents.length+1}`, role: "custom", model: null, instructions: "", description: "", keywords: [] })
    const name = await promptText("Subagent name", base.name, "Name")
    if (name === null) return
    const description = await promptText("Description", base.description, "Description")
    if (description === null) return
    const role = await promptText("Role (research/debug/code-review/testing/custom)", base.role, "Role")
    if (role === null) return
    const instructions = await promptText("Instructions", base.instructions, "System instructions")
    if (instructions === null) return
    const provider = await promptText("Provider ID (empty to keep none)", base.model?.providerID ?? "", "providerID")
    if (provider === null) return
    const model = provider.trim() ? await promptText("Model ID", base.model?.modelID ?? "", "modelID") : ""
    if (model === null) return
    const variant = provider.trim() ? await promptText("Variant (optional)", base.model?.variant ?? "", "variant") : ""
    if (variant === null) return
    const keywords = await promptText("Keywords (comma separated)", (base.keywords||[]).join(", "), "keywords")
    if (keywords === null) return

    const nextAgent: SubagentConfig = {
      ...base,
      name: name.trim() || base.name,
      description: description.trim(),
      role: (["research","debug","code-review","testing","custom"].includes(role.trim()) ? role.trim() : base.role) as any,
      instructions: instructions.trim(),
      model: provider.trim() && String(model).trim() ? { providerID: provider.trim(), modelID: String(model).trim(), ...(String(variant).trim() ? { variant: String(variant).trim() } : {}) } : null,
      keywords: keywords.split(",").map((s) => s.trim()).filter(Boolean),
    }
    try {
      const parsed = parseAgent(nextAgent)
      await saveConfig(mergeAgent(config, parsed))
    } catch (e: any) {
      toast(e?.message ?? "Failed to save agent.", "error")
    }
  }

  const listAgents = () => {
    const opts = config.agents.map((a) => ({
      title: `${a.enabled ? "●" : "○"} ${a.name}`,
      value: a.id,
      description: `${a.role} · ${shortModel(a.model)} · ${agentIDFor(a.id)}`,
    }))
    opts.push({ title: "Back", value: "__back__", description: "" })
    select("Subagents", opts, async (opt) => {
      if (opt.value === "__back__") return mainMenu()
      const agent = config.agents.find((a) => a.id === opt.value)
      if (!agent) return mainMenu()
      agentMenu(agent)
    })
  }

  const agentMenu = (agent: SubagentConfig) => {
    select(`${agent.name}`, [
      { title: agent.enabled ? "Disable" : "Enable", value: "toggle", description: agent.enabled ? "Disable this subagent" : "Enable this subagent" },
      { title: "Edit", value: "edit", description: "Edit name, role, model, instructions" },
      { title: "Delete", value: "delete", description: "Delete this subagent" },
      { title: "Back", value: "back", description: "" },
    ], async (opt) => {
      if (opt.value === "back") return listAgents()
      if (opt.value === "toggle") {
        await saveConfig({ ...config, agents: config.agents.map((a) => a.id === agent.id ? { ...a, enabled: !a.enabled } : a) })
        return mainMenu()
      }
      if (opt.value === "edit") { api.ui.dialog.clear(); return editAgent(agent) }
      if (opt.value === "delete") {
        api.ui.dialog.clear()
        const ok = await confirm("Delete subagent", `Delete "${agent.name}"?`)
        if (ok) {
          await saveConfig({ ...config, agents: config.agents.filter((a) => a.id !== agent.id) })
          toast("Subagent deleted.", "success")
        }
        return mainMenu()
      }
    })
  }

  const routingMenu = () => {
    select("Routing", [
      { title: `Mode: ${config.routing.mode}`, value: "mode", description: "off / suggest / auto" },
      { title: `Team style: ${config.routing.management ?? "manager"}`, value: "management", description: "off / manager / cowork / split" },
      { title: `Max parallel: ${config.routing.maxParallel}`, value: "parallel", description: "1-16" },
      { title: `Keep sessions: ${config.routing.keepSessions ? "on" : "off"}`, value: "keep", description: "Keep child sessions after run" },
      { title: "Back", value: "back", description: "" },
    ], async (opt) => {
      if (opt.value === "back") return mainMenu()
      if (opt.value === "mode") {
        api.ui.dialog.clear()
        return select("Routing mode", [
          { title: "off", value: "off", description: "No automatic routing" },
          { title: "suggest", value: "suggest", description: "Suggest and confirm" },
          { title: "auto", value: "auto", description: "Route automatically" },
        ], async (m) => { api.ui.dialog.clear(); await saveConfig({ ...config, routing: { ...config.routing, mode: m.value } }); mainMenu() })
      }
      if (opt.value === "management") {
        api.ui.dialog.clear()
        return select("Team style", [
          { title: "off", value: "off", description: "No team policy" },
          { title: "manager", value: "manager", description: "AI plans, delegates and reviews" },
          { title: "cowork", value: "cowork", description: "AI works alongside the team" },
          { title: "split", value: "split", description: "Each agent gets its own subtask" },
        ], async (m) => { api.ui.dialog.clear(); await saveConfig({ ...config, routing: { ...config.routing, management: m.value } }); mainMenu() })
      }
      if (opt.value === "parallel") {
        api.ui.dialog.clear()
        const v = await promptText("Max parallel (1-16)", String(config.routing.maxParallel))
        if (v !== null) {
          const n = Math.max(1, Math.min(16, parseInt(v, 10) || config.routing.maxParallel))
          await saveConfig({ ...config, routing: { ...config.routing, maxParallel: n } })
        }
        return mainMenu()
      }
      if (opt.value === "keep") {
        await saveConfig({ ...config, routing: { ...config.routing, keepSessions: !config.routing.keepSessions } })
        return mainMenu()
      }
    })
  }

  const runTaskFlow = async (presetTask?: string) => {
    await refresh()
    const task = presetTask ?? await promptText("Task for subagents", "", "Describe the task")
    if (task === null) return
    const t = task.trim()
    if (!t) { toast("Task is required.", "warning"); return mainMenu() }
    const enabled = config.agents.filter((a) => a.enabled)
    if (enabled.length === 0) { toast("No enabled subagents.", "warning"); return mainMenu() }

    const doRun = async (agentIDs: string[]) => {
      const bridge = new V1Bridge(directory, async () => ({}))
      const cmd = { id: `cmd_${Date.now()}`, type: "runStart", task: t, agentIDs }
      const res = await (await import("./v1-bridge.js")).sendBridgeCommand(directory, cmd, 10000)
      if (res?.ok) toast(`Started ${res.runs?.length ?? agentIDs.length} run(s).`, "success")
      else toast(res?.error ?? "Failed to start runs.", "error")
      api.ui.dialog.clear()
    }

    if (config.routing.mode === "auto") {
      const s = suggestRoute(config, t)
      if (s.suggested) return doRun([s.suggested])
    }
    if (config.routing.mode === "suggest") {
      const s = suggestRoute(config, t)
      if (s.suggested) {
        return select("Suggested subagent", [
          { title: `Use ${config.agents.find(a=>a.id===s.suggested)?.name ?? s.suggested}`, value: "use", description: `Suggested by routing` },
          { title: "Choose manually", value: "manual", description: "" },
          { title: "Cancel", value: "cancel", description: "" },
        ], async (opt) => {
          if (opt.value === "use") return doRun([s.suggested!])
          if (opt.value === "manual") { api.ui.dialog.clear(); return manualPick(t, enabled, doRun) }
          api.ui.dialog.clear(); return mainMenu()
        })
      }
    }
    return manualPick(t, enabled, doRun)
  }

  const manualPick = (task: string, enabled: SubagentConfig[], doRun: (ids: string[]) => Promise<void>) => {
    const selected = new Set<string>()
    const render = () => {
      const opts = enabled.map((a) => ({ title: `${selected.has(a.id)?"[x]":"[ ]"} ${a.name}`, value: a.id, description: shortModel(a.model) }))
      opts.push({ title: "Run selected", value: "__run__", description: `${selected.size} selected` })
      opts.push({ title: "Cancel", value: "__cancel__", description: "" })
      select(`Select subagents for: ${task.slice(0,40)}`, opts, async (opt) => {
        if (opt.value === "__cancel__") { api.ui.dialog.clear(); return mainMenu() }
        if (opt.value === "__run__") { if (selected.size===0){toast("Select at least one.","warning"); return render()} return doRun([...selected]) }
        if (selected.has(opt.value)) selected.delete(opt.value); else selected.add(opt.value)
        render()
      })
    }
    render()
  }

  const statusView = async () => {
    await refresh()
    const lines = runs.slice(-20).map(fmtRun)
    const msg = lines.length ? lines.join("\n") : "No runs yet."
    openDialog(() => (
      <api.ui.DialogAlert title="Subagent runs" message={msg} onConfirm={() => { api.ui.dialog.clear(); mainMenu() }} />
    ))
  }

  const mainMenu = async () => {
    await refresh()
    select("Subagents", [
      { title: "Create subagent", value: "create", description: "Add a new subagent" },
      { title: "List subagents", value: "list", description: `${config.agents.length} configured` },
      { title: "Run task", value: "run", description: "Route or manually run subagents" },
      { title: "Routing", value: "routing", description: `Mode: ${config.routing.mode}, parallel: ${config.routing.maxParallel}` },
      { title: "Status", value: "status", description: `${runs.filter(r=>r.state==="running"||r.state==="queued").length} active` },
      { title: "Reload config", value: "reload", description: "Reload .opencode/subagents.json" },
      { title: "Close", value: "close", description: "" },
    ], async (opt) => {
      api.ui.dialog.clear()
      if (opt.value === "close") return
      if (opt.value === "create") return editAgent()
      if (opt.value === "list") return listAgents()
      if (opt.value === "run") return runTaskFlow()
      if (opt.value === "routing") return routingMenu()
      if (opt.value === "status") return statusView()
      if (opt.value === "reload") { await refresh(); toast("Config reloaded.", "success"); return mainMenu() }
    })
  }

  const unregister = api.command.register(() => [
    {
      title: "Subagents: manage",
      value: "subagents.manage",
      slash: { name: "subagents", aliases: ["agents"] },
      onSelect: async () => { await mainMenu() },
    },
    {
      title: "Subagents: status",
      value: "subagents.status",
      onSelect: async () => { await statusView() },
    },
  ])

  // Refresh on state file updates (best effort)
  const unsub = api.event?.on?.("file.watcher.updated", async (ev: any) => {
    const file = ev?.properties?.file ?? ev?.data?.file
    if (typeof file === "string" && (file.includes("subagents.state.json") || file.includes("subagents.json"))) await refresh()
  })

  const dispose = () => {
    try { unregister() } catch {}
    try { if (typeof unsub === "function") unsub() } catch {}
    try { store.close() } catch {}
  }
  try { api.lifecycle.onDispose(dispose) } catch {}
}

const plugin = {
  id: "opencode-subagents:tui",
  tui,
}

export default plugin
