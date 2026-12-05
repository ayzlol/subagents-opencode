import type { SubagentsConfig } from "../config/types.js";
import { executeRunRequest } from "../core/run-tool.js";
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
        const input = (typeof rawInput === "object" && rawInput !== null ? rawInput : {}) as Record<string, unknown>;
        const content = await executeRunRequest(
          runner,
          getConfig(),
          input,
          context.sessionID,
          context.signal,
        );
        return { content };
      },
    });
  })) as { dispose(): Promise<void> };
}
