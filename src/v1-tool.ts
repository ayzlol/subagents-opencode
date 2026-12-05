import type { SubagentsConfig } from "./config/types.js";
import { executeRunRequest } from "./core/run-tool.js";
import type { Runner } from "./core/runner.js";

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
      const input = (typeof args === "object" && args !== null ? args : {}) as Record<string, unknown>;
      return executeRunRequest(runner, getConfig(), input, context?.sessionID, context?.abort);
    },
  };
}
