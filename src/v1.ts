import { ConfigStore, defaultGlobalConfigPath } from "./config/store.js"
import { createEmptyConfig } from "./config/defaults.js"
import { ConfigError, mergeAgent, parseAgent, parseConfig } from "./config/validate.js"
import { agentIDFor, type SubagentsConfig, type RunRecord } from "./config/types.js"
import { buildAgentSystemPrompt } from "./core/agents.js"
import { resolveRunRequest } from "./core/run-tool.js"
import { Runner } from "./core/runner.js"
import { createV1Host } from "./v1-host.js"
import { createV1SubagentsTool } from "./v1-tool.js"
import { V1Bridge } from "./v1-bridge.js"
import { buildTeamPolicy, TEAM_POLICY_MARKER } from "./server/policy.js"

type Any = Record<string, unknown>
const asRecord = (v: unknown): Any => (typeof v === "object" && v !== null ? (v as Any) : {})
const asString = (v: unknown) => (typeof v === "string" ? v : undefined)
function errorMessage(e: unknown) { if (e instanceof Error && e.message.trim()) return e.message; if (typeof e === "string" && e.trim()) return e; return "Unknown error." }
function configErrorPayload(e: unknown) { if (e instanceof ConfigError) return { error: e.message, errors: e.errors }; const m = errorMessage(e); return { error: m, errors: [m] } }

function injectAgents(config: SubagentsConfig, target: Any) {
  const agentMap = asRecord(target.agent)
  target.agent = agentMap
  const keep = new Set(config.agents.filter((a) => a.enabled).map((a) => agentIDFor(a.id)))
  for (const key of Object.keys(agentMap)) {
    if (key.startsWith("subagent_") && !keep.has(key)) delete agentMap[key]
  }
  for (const agent of config.agents) {
    if (!agent.enabled) continue
    const id = agentIDFor(agent.id)
    const prev = asRecord(agentMap[id])
    const prevPermission = asRecord(prev.permission)
    const prevSkill = asRecord(prevPermission.skill)
    const deniedSkills = agent.capabilities?.deniedSkills ?? []
    agentMap[id] = {
      ...prev,
      name: agent.name,
      description: agent.description,
      mode: "subagent",
      prompt: buildAgentSystemPrompt(agent),
      model: agent.model ? `${agent.model.providerID}/${agent.model.modelID}` : prev.model,
      ...(agent.model?.variant ? { variant: agent.model.variant } : {}),
      ...(deniedSkills.length > 0
        ? {
            permission: {
              ...prevPermission,
              skill: {
                ...prevSkill,
                ...Object.fromEntries(deniedSkills.map((skill) => [skill, "deny"])),
              },
            },
          }
        : {}),
    }
  }
}

async function server(input: any, options?: Record<string, unknown>): Promise<any> {
  const directory = input.directory ?? input.worktree ?? process.cwd()
  const configPath = typeof options?.configPath === "string" ? options.configPath : undefined
  const store = new ConfigStore(directory, configPath, { globalPath: configPath ? null : defaultGlobalConfigPath() })
  let currentConfig: SubagentsConfig = createEmptyConfig()
  let configExists = false
  let configError: string | undefined

  try { const loaded = await store.load(); currentConfig = loaded.config; configExists = loaded.exists }
  catch (error) { configError = configErrorPayload(error).error }

  const host = createV1Host(input.client, directory)
  let bridge: V1Bridge | null = null

  const pushState = async () => {
    await bridge?.writeState({ config: currentConfig, configExists, configError, runs: runner.list() }).catch(() => {})
  }

  const runner = new Runner({
    host,
    getConfig: () => currentConfig,
    onRunsChanged: () => { void pushState() },
    onNotice: async () => {},
  })

  const reload = async () => {
    try { const loaded = await store.load(); currentConfig = loaded.config; configExists = loaded.exists; configError = undefined; runner.kick() }
    catch (error) { configError = configErrorPayload(error).error }
    await pushState()
  }
  await store.watch(reload)

  bridge = new V1Bridge(directory, async (cmd) => {
    const type = asString(cmd?.type)
    if (type === "status") return { ok: true, config: currentConfig, configExists, configError, runs: runner.list() }
    if (type === "reload") { await reload(); return { ok: true, config: currentConfig } }
    if (type === "runStart") {
      const resolved = resolveRunRequest(
        currentConfig,
        { task: cmd.task, agents: cmd.agentIDs, assignments: cmd.assignments, mode: cmd.mode },
        { autoWhenUnset: false },
      )
      if (!resolved.ok) return { ok: false, error: resolved.error }
      const runs = runner.start({ task: resolved.value.task, agentIDs: resolved.value.agentIDs, entries: resolved.value.entries, parentSessionID: asString(cmd.parentSessionID) })
      await pushState()
      return { ok: true, runs }
    }
    if (type === "runCancel") { const id = asString(cmd.runID); if (!id) return { ok: false, error: "runID required" }; const run = await runner.cancel(id); await pushState(); return { ok: true, run } }
    if (type === "runClear") { const { removed, deletedSessions } = runner.clear(); await pushState(); return { ok: true, removed, deletedSessions } }
    if (type === "runList") return { ok: true, runs: runner.list(asString(cmd.parentSessionID)) }
    return { ok: false, error: `Unknown command: ${type}` }
  })
  await bridge.start()
  await pushState()

  let subagentsRunTool: any
  try {
    const mod = await (Function("p", "return import(p)") as any)("@opencode-ai/plugin")
    const toolFn = (mod as any).tool
    const z = toolFn?.schema
    if (toolFn && z) {
      const base = createV1SubagentsTool(runner, () => currentConfig)
      subagentsRunTool = toolFn({
        description: base.description,
        args: {
          task: z.string().optional().describe("Shared task for every selected subagent."),
          agents: z.array(z.string()).optional().describe("Subagent config ids or names to run."),
          assignments: z.array(z.object({ agent: z.string(), task: z.string() })).optional().describe("Per-agent tasks."),
          mode: z.enum(["manual", "auto"]).optional().describe("Routing mode when agents are omitted."),
        },
        async execute(args: any, context: any) { return await base.execute(args, context) },
      })
    } else {
      subagentsRunTool = createV1SubagentsTool(runner, () => currentConfig)
    }
  } catch {
    subagentsRunTool = createV1SubagentsTool(runner, () => currentConfig)
  }

  return {
    async config(cfg: any) { injectAgents(currentConfig, cfg as unknown as Any) },
    tool: { subagents_run: subagentsRunTool },
    async "experimental.chat.system.transform"(input: any, output: any) {
      try {
        const policy = buildTeamPolicy(currentConfig)
        if (!policy || !Array.isArray(output?.system)) return
        if (output.system.some((part: any) => typeof part === "string" && part.includes(TEAM_POLICY_MARKER))) return
        const sessionID = asString(input?.sessionID)
        if (sessionID && runner.list().some((run) => run.sessionID === sessionID)) return
        output.system.push(policy)
      } catch {
        // V1 hosts may not expose the hook; routing still works without it.
      }
    },
    async event(evt: any) {
      const e = asRecord(evt?.event)
      if (e.type === "file.watcher.updated") {
        const file = asString(asRecord(e.properties).file)
        if (file && file.includes("subagents.json")) await reload()
      }
    },
    async dispose() {
      await runner.dispose().catch(() => undefined)
      await bridge?.close().catch(() => undefined)
      try { store.close() } catch {}
    },
  }
}

/**
 * OpenCode V2 loads the same package entry as a `Plugin.define` object. The
 * V2 setup is imported lazily so a V1 host, which knows nothing about
 * `@opencode/plugin`, never has to resolve it.
 */
const setup = async (ctx: any) => {
  const mod = await import("./index.js")
  return (mod.default as any).setup(ctx)
}

const plugin = {
  id: "opencode-subagents",
  server,
  setup,
}

export default plugin
