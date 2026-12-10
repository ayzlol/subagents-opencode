import { MAX_PARALLEL, modelLabel, type RunRecord, type SubagentsConfig } from "../config/types.js";
import { resolveAgent, suggestRoute } from "./router.js";
import type { Runner } from "./runner.js";

/**
 * Shared request handling for every `subagents_run` surface (V2 tool, V1
 * tool, V1 file bridge, and the RPC `runStart` method). Keeping resolution,
 * the 16-run cap, auto-routing, and reporting in one place prevents the
 * surfaces from drifting apart.
 */

export interface RunAssignmentInput {
  agent: string;
  task: string;
}

export interface RunRequestInput {
  task?: unknown;
  agents?: unknown;
  assignments?: unknown;
  mode?: unknown;
}

export interface ResolvedRunRequest {
  task: string;
  agentIDs: string[];
  entries: { agentID: string; task?: string }[];
}

type ResolveResult =
  | { ok: true; value: ResolvedRunRequest }
  | { ok: false; error: string };

interface AbortLikeSignal {
  aborted: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addEventListener?: (type: string, listener: () => void, options?: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  removeEventListener?: (type: string, listener: () => void, options?: any) => void;
}

function asTaskText(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function asRunAssignments(value: unknown): RunAssignmentInput[] {
  if (!Array.isArray(value)) return [];
  const result: RunAssignmentInput[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    const agent = asTaskText(record.agent);
    const task = asTaskText(record.task);
    if (agent && task) result.push({ agent, task });
  }
  return result;
}

export function asRunAgentIDs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

export function availableAgents(config: SubagentsConfig): string {
  const enabled = config.agents.filter((agent) => agent.enabled);
  if (enabled.length === 0) return "No subagents are configured.";
  return enabled.map((agent) => `- ${agent.id} (${agent.name}, ${agent.role})`).join("\n");
}

export function formatRunReport(runs: RunRecord[]): string {
  const groupID = runs.find((run) => run.groupID)?.groupID;
  const header = groupID ? `Team: ${groupID} (shared notes: .opencode/subagents.team.${groupID}.jsonl)\n` : "";
  return (
    header +
    runs
      .map((run) => {
        const detail =
          run.state === "completed"
            ? (run.summary ?? "Completed with no summary.")
            : run.state === "failed"
              ? (run.error ?? "Failed.")
              : run.state === "cancelled"
                ? "Cancelled."
                : run.state;
        return `${run.agentName} | ${modelLabel(run.model)} | ${run.state} | ${detail}`;
      })
      .join("\n")
  );
}

/**
 * Resolve a run request to concrete per-agent entries. `autoWhenUnset`
 * mirrors the tool surfaces (fall back to configured `auto` routing); the
 * RPC surface passes false so an empty selection is an explicit error
 * unless `mode: "auto"` was requested.
 */
export function resolveRunRequest(
  config: SubagentsConfig,
  input: RunRequestInput,
  options: { autoWhenUnset: boolean },
): ResolveResult {
  const task = asTaskText(input.task);
  const assignments = asRunAssignments(input.assignments);
  if (!task && assignments.length === 0) {
    return { ok: false, error: "Provide a `task` or at least one entry in `assignments`." };
  }

  const mode = input.mode === "manual" || input.mode === "auto" ? input.mode : undefined;
  const agentIDs = asRunAgentIDs(input.agents);
  // An assignment is the more specific instruction: when both `agents` and
  // `assignments` name the same agent, run it once with the assignment task.
  const assignedIDs = new Set(
    assignments
      .map((assignment) => resolveAgent(config, assignment.agent)?.id)
      .filter((id): id is string => Boolean(id)),
  );
  const rawEntries: { agent: string; task?: string }[] = [
    ...agentIDs
      .filter((agent) => {
        const resolved = resolveAgent(config, agent);
        return !resolved || !assignedIDs.has(resolved.id);
      })
      .map((agent) => ({ agent })),
    ...assignments.map((assignment) => ({ agent: assignment.agent, task: assignment.task })),
  ];

  if (rawEntries.length === 0) {
    const shouldAuto =
      mode === "manual" ? false : mode === "auto" ? true : options.autoWhenUnset && config.routing.mode === "auto";
    if (!shouldAuto) {
      return {
        ok: false,
        error: "No subagent specified. Choose one or more agent ids and call subagents_run again.",
      };
    }
    const suggestion = suggestRoute(config, task ?? assignments[0]?.task ?? "");
    if (!suggestion.suggested) {
      return { ok: false, error: "No suitable subagent was found for this task." };
    }
    rawEntries.push({ agent: suggestion.suggested });
  }

  if (rawEntries.length > MAX_PARALLEL) {
    return { ok: false, error: `At most ${MAX_PARALLEL} subagent runs can be started in one call.` };
  }

  const entries: { agentID: string; task?: string }[] = [];
  const errors: string[] = [];
  for (const raw of rawEntries) {
    const agent = resolveAgent(config, raw.agent);
    if (!agent) {
      const message = `Unknown subagent "${raw.agent}".`;
      if (!errors.includes(message)) errors.push(message);
      continue;
    }
    if (!agent.enabled) {
      const message = `Subagent "${agent.id}" is disabled.`;
      if (!errors.includes(message)) errors.push(message);
      continue;
    }
    entries.push(raw.task ? { agentID: agent.id, task: raw.task } : { agentID: agent.id });
  }
  if (errors.length > 0) return { ok: false, error: errors.join(" ") };
  if (entries.length === 0) return { ok: false, error: "No subagent runs were started." };

  return {
    ok: true,
    value: {
      task: task ?? assignments[0]!.task,
      agentIDs: [...new Set(entries.map((entry) => entry.agentID))],
      entries,
    },
  };
}

/** Start runs for a tool call, wait for them, and format the text report. */
export async function executeRunRequest(
  runner: Runner,
  config: SubagentsConfig,
  input: RunRequestInput,
  parentSessionID: string | undefined,
  signal?: AbortLikeSignal,
): Promise<string> {
  const resolved = resolveRunRequest(config, input, { autoWhenUnset: true });
  if (!resolved.ok) {
    const error = resolved.error;
    if (error.includes("Unknown subagent") || error.includes("is disabled")) {
      return `${error}\n\nValid subagent ids:\n${availableAgents(config)}`;
    }
    if (error.startsWith("No subagent specified") || error.startsWith("No suitable")) {
      return `${error}\n\nAvailable subagents:\n${availableAgents(config)}`;
    }
    return `Error: ${error}`;
  }

  const runs = runner.start({
    task: resolved.value.task,
    agentIDs: resolved.value.agentIDs,
    entries: resolved.value.entries,
    ...(parentSessionID ? { parentSessionID } : {}),
  });
  if (runs.length === 0) {
    return "No subagent runs were started. Check that the selected subagents are enabled.";
  }

  const runIDs = runs.map((run) => run.runID);
  let aborted = false;
  const onAbort = () => {
    aborted = true;
    void Promise.all(runIDs.map((runID) => runner.cancel(runID))).catch(() => undefined);
  };

  if (signal?.aborted) onAbort();
  else signal?.addEventListener?.("abort", onAbort, { once: true });

  try {
    await runner.waitAll(runIDs);
  } finally {
    signal?.removeEventListener?.("abort", onAbort);
  }

  const allRuns = runner.list();
  const wanted = new Set<string>(runIDs);
  for (let depth = 0; depth < 3; depth += 1) {
    let grew = false;
    for (const run of allRuns) {
      if (run.retryOf && wanted.has(run.retryOf) && !wanted.has(run.runID)) {
        wanted.add(run.runID);
        grew = true;
      }
    }
    if (!grew) break;
  }
  const finalRuns = allRuns.filter((run) => wanted.has(run.runID));
  if (aborted) return `Subagent run cancelled.\n\n${formatRunReport(finalRuns)}`;
  return formatRunReport(finalRuns);
}
