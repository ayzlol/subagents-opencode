import { modelLabel, type SubagentsConfig } from "./config/types.js"
import { resolveAgent, suggestRoute } from "./core/router.js"
import type { Runner } from "./core/runner.js"

function availableAgents(config: SubagentsConfig): string {
  const enabled = config.agents.filter((a) => a.enabled)
  if (enabled.length === 0) return "No subagents are configured."
  return enabled.map((a) => `- ${a.id} (${a.name}, ${a.role})`).join("\n")
}

function formatRunReport(runs: ReturnType<Runner["list"]>): string {
  const groupID = runs.find((run) => run.groupID)?.groupID
  const header = groupID ? `Team: ${groupID} (shared notes: .opencode/subagents.team.${groupID}.jsonl)\n` : ""
  return header + runs.map((run) => {
    const detail = run.state === "completed" ? (run.summary ?? "Completed with no summary.")
      : run.state === "failed" ? (run.error ?? "Failed.")
      : run.state === "cancelled" ? "Cancelled."
      : run.state
    return `${run.agentName} | ${modelLabel(run.model)} | ${run.state} | ${detail}`
  }).join("\n")
}

export function createV1SubagentsTool(runner: Runner, getConfig: () => SubagentsConfig) {
  return {
    description: "Run one or more configured subagents on a task. Use agent ids from subagent config; omit agents to route automatically or get suggestions.",
    args: {
      task: { type: "string", description: "Shared task for every selected subagent." } as any,
      agents: { type: "array", items: { type: "string" }, description: "Subagent config ids or names to run." } as any,
      assignments: { type: "array", items: { type: "object" }, description: "Per-agent tasks: [{ agent, task }]." } as any,
      mode: { type: "string", enum: ["manual", "auto"], description: "Routing mode when agents are omitted." } as any,
    },
    async execute(args: any, context: any) {
      const task = typeof args?.task === "string" ? args.task.trim() : ""
      const assignments: { agent: string; task: string }[] = Array.isArray(args?.assignments)
        ? args.assignments
            .map((entry: any) => ({ agent: String(entry?.agent ?? "").trim(), task: String(entry?.task ?? "").trim() }))
            .filter((entry: any) => entry.agent && entry.task)
        : []
      if (!task && assignments.length === 0) return "Error: provide a `task` or at least one entry in `assignments`."
      const config = getConfig()
      const requested: string[] = Array.isArray(args?.agents) ? args.agents.filter((x: any) => typeof x === "string").map((x: string) => x.trim()).filter(Boolean) : []
      for (const assignment of assignments) { if (!requested.includes(assignment.agent)) requested.push(assignment.agent) }
      const mode = args?.mode === "manual" || args?.mode === "auto" ? args.mode : undefined

      let agentIDs: string[] = []
      if (requested.length === 0) {
        const shouldAuto = mode === "manual" ? false : mode === "auto" ? true : config.routing.mode === "auto"
        if (shouldAuto) {
          const suggestion = suggestRoute(config, task || assignments[0]?.task || "")
          if (!suggestion.suggested) return "No suitable subagent was found for this task.\n\nAvailable subagents:\n" + availableAgents(config)
          agentIDs = [suggestion.suggested]
        } else {
          return "No subagent specified. Choose one or more agent ids and call subagents_run again.\n\nAvailable subagents:\n" + availableAgents(config)
        }
      }

      const entries: { agentID: string; task?: string }[] = []
      if (requested.length > 0) {
        const errors: string[] = []
        const rawEntries: { agent: string; task?: string }[] = [
          ...(Array.isArray(args?.agents) ? args.agents.filter((x: any) => typeof x === "string") : []).map((agent: string) => ({ agent })),
          ...assignments.map((assignment) => ({ agent: assignment.agent, task: assignment.task })),
        ]
        if (rawEntries.length > 16) return "Error: at most 16 subagent runs can be started in one call."
        for (const raw of rawEntries) {
          const agent = resolveAgent(config, raw.agent)
          if (!agent) { const m = `Unknown subagent "${raw.agent}".`; if (!errors.includes(m)) errors.push(m); continue }
          if (!agent.enabled) { const m = `Subagent "${agent.id}" is disabled.`; if (!errors.includes(m)) errors.push(m); continue }
          entries.push(raw.task ? { agentID: agent.id, task: raw.task } : { agentID: agent.id })
        }
        if (errors.length > 0) return errors.join(" ") + "\n\nValid subagent ids:\n" + availableAgents(config)
        agentIDs = [...new Set(entries.map((entry) => entry.agentID))]
      }

      const runs = runner.start({ task: task || assignments[0]!.task, agentIDs, ...(entries.length > 0 ? { entries } : {}), parentSessionID: context?.sessionID })
      if (runs.length === 0) return "No subagent runs were started. Check that the selected subagents are enabled."
      const runIDs = runs.map((r) => r.runID)
      let aborted = false
      const onAbort = () => { aborted = true; void Promise.all(runIDs.map((id) => runner.cancel(id))).catch(() => undefined) }
      if (context?.abort?.aborted) onAbort()
      else context?.abort?.addEventListener?.("abort", onAbort, { once: true })
      try { await runner.waitAll(runIDs) }
      finally { context?.abort?.removeEventListener?.("abort", onAbort) }
      const finalRuns = runner.list().filter((r) => runIDs.includes(r.runID))
      if (aborted) return "Subagent run cancelled.\n\n" + formatRunReport(finalRuns)
      return formatRunReport(finalRuns)
    },
  }
}
