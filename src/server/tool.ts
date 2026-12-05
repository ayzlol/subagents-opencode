import { modelLabel, type SubagentsConfig } from "../config/types.js";
import { resolveAgent, suggestRoute } from "../core/router.js";
import type { Runner } from "../core/runner.js";

interface ToolEditor {
  add(tool: {
    name: string;
    description: string;
    input: unknown;
    options?: unknown;
    execute: (
      input: unknown,
      context: { sessionID: string; signal: AbortSignal },
    ) => Promise<{ content: string }>;
  }): void;
}

interface ToolTransformContext {
  tool: {
    transform: (callback: (editor: ToolEditor) => void) => Promise<unknown>;
  };
}

interface ToolInput {
  task?: unknown;
  agents?: unknown;
  mode?: unknown;
  assignments?: unknown;
}

interface Assignment {
  agent: string;
  task: string;
}

function asAssignments(value: unknown): Assignment[] {
  if (!Array.isArray(value)) return [];
  const result: Assignment[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    const agent = asTask(record.agent);
    const task = asTask(record.task);
    if (agent && task) result.push({ agent, task });
  }
  return result;
}

function asTask(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asMode(value: unknown): "manual" | "auto" | undefined {
  return value === "manual" || value === "auto" ? value : undefined;
}

function asAgentIDs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function availableAgents(config: SubagentsConfig): string {
  const enabled = config.agents.filter((agent) => agent.enabled);
  if (enabled.length === 0) return "No subagents are configured.";
  return enabled
    .map((agent) => `- ${agent.id} (${agent.name}, ${agent.role})`)
    .join("\n");
}

function formatRunReport(runs: ReturnType<Runner["list"]>): string {
  const groupID = runs.find((run) => run.groupID)?.groupID;
  const header = groupID
    ? `Team: ${groupID} (shared notes: .opencode/subagents.team.${groupID}.jsonl)\n`
    : "";
  return header + runs
    .map((run) => {
      const detail = run.state === "completed"
        ? (run.summary ?? "Completed with no summary.")
        : run.state === "failed"
          ? (run.error ?? "Failed.")
          : run.state === "cancelled"
            ? "Cancelled."
            : run.state;
      return `${run.agentName} | ${modelLabel(run.model)} | ${run.state} | ${detail}`;
    })
    .join("\n");
}

export async function registerSubagentsTool(
  ctx: ToolTransformContext,
  runner: Runner,
  getConfig: () => SubagentsConfig,
): Promise<{ dispose(): Promise<void> }> {
  return (await ctx.tool.transform((editor) => {
    editor.add({
      name: "subagents_run",
      description:
        "Run one or more configured subagents. Give a shared task with `task` + `agents`, or give every agent its own subtask with `assignments`. Omit agents to route automatically.",
      input: {
        type: "object",
        properties: {
          task: { type: "string", description: "Shared task for every selected subagent." },
          agents: {
            type: "array",
            items: { type: "string" },
            description: "Subagent config ids or names to run.",
          },
          assignments: {
            type: "array",
            description: "Per-agent tasks. Overrides `task` for the listed agents.",
            items: {
              type: "object",
              properties: {
                agent: { type: "string", description: "Subagent config id or name." },
                task: { type: "string", description: "That agent's own subtask." },
              },
              required: ["agent", "task"],
              additionalProperties: false,
            },
          },
          mode: {
            type: "string",
            enum: ["manual", "auto"],
            description: "Routing mode when agents are omitted.",
          },
        },
        additionalProperties: false,
      },
      execute: async (rawInput: unknown, context) => {
        const input = (typeof rawInput === "object" && rawInput !== null ? rawInput : {}) as ToolInput;
        const task = asTask(input.task);
        const assignments = asAssignments(input.assignments);
        if (!task && assignments.length === 0) {
          return { content: "Error: provide a `task` or at least one entry in `assignments`." };
        }

        const config = getConfig();
        const requested = asAgentIDs(input.agents);
        for (const assignment of assignments) {
          if (!requested.includes(assignment.agent)) requested.push(assignment.agent);
        }
        const mode = asMode(input.mode);
        let agentIDs: string[] = [];

        if (requested.length === 0) {
          const shouldAuto =
            mode === "manual" ? false : mode === "auto" ? true : config.routing.mode === "auto";
          if (shouldAuto) {
            const suggestion = suggestRoute(config, task ?? "");
            if (!suggestion.suggested) {
              return {
                content:
                  "No suitable subagent was found for this task.\n\nAvailable subagents:\n" +
                  availableAgents(config),
              };
            }
            agentIDs = [suggestion.suggested];
          } else {
            return {
              content:
                "No subagent specified. Choose one or more agent ids and call subagents_run again.\n\nAvailable subagents:\n" +
                availableAgents(config),
            };
          }
        }

        const entries: { agentID: string; task?: string }[] = [];
        if (requested.length > 0) {
          const errors: string[] = [];
          const rawEntries: { agent: string; task?: string }[] = [
            ...asAgentIDs(input.agents).map((agent) => ({ agent })),
            ...assignments.map((assignment) => ({ agent: assignment.agent, task: assignment.task })),
          ];
          if (rawEntries.length > 16) {
            return { content: "Error: at most 16 subagent runs can be started in one call." };
          }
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
          if (errors.length > 0) {
            return {
              content:
                errors.join(" ") +
                "\n\nValid subagent ids:\n" +
                availableAgents(config),
            };
          }
          agentIDs = [...new Set(entries.map((entry) => entry.agentID))];
        }

        const runs = runner.start({
          task: task ?? assignments[0]!.task,
          agentIDs,
          ...(entries.length > 0 ? { entries } : {}),
          parentSessionID: context.sessionID,
        });

        if (runs.length === 0) {
          return { content: "No subagent runs were started. Check that the selected subagents are enabled." };
        }

        const runIDs = runs.map((run) => run.runID);
        let aborted = false;
        const onAbort = () => {
          aborted = true;
          void Promise.all(runIDs.map((runID) => runner.cancel(runID))).catch(() => undefined);
        };

        if (context.signal.aborted) onAbort();
        else context.signal.addEventListener("abort", onAbort, { once: true });

        try {
          await runner.waitAll(runIDs);
        } finally {
          context.signal.removeEventListener("abort", onAbort);
        }

        const finalRuns = runner.list().filter((run) => runIDs.includes(run.runID));
        if (aborted) {
          return {
            content: "Subagent run cancelled.\n\n" + formatRunReport(finalRuns),
          };
        }

        return { content: formatRunReport(finalRuns) };
      },
    });
  })) as { dispose(): Promise<void> };
}
