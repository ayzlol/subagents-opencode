import type { ManagementMode, SubagentConfig, SubagentsConfig } from "../config/types.js";

/**
 * Injects a short team policy into the primary session's system prompt so the
 * assistant knows how to use the configured subagents. Subagent sessions never
 * receive it.
 *
 * The desktop host exposes `ctx.session.hook("context", ...)`; V1 hosts do not,
 * so registration is best effort and a failure leaves routing untouched.
 */

export const TEAM_POLICY_MARKER = "[Subagent team]";

const MODE_RULES: Record<Exclude<ManagementMode, "off">, string[]> = {
  manager: [
    "You are the team lead. Plan the work, delegate the parts a specialist handles better, and verify what comes back.",
    "Call the subagents_run tool with the matching agent id(s); independent parts can run in one call.",
    "Give each agent its own subtask with assignments: [{ agent, task }].",
    "Do not report delegated work as finished until you have checked its output.",
  ],
  cowork: [
    "You work alongside the team on the same project.",
    "Start the parallel parts in one subagents_run call, then do the coordination or integration part yourself.",
    "When an agent is blocked, give it a focused follow-up task with assignments and run it again.",
    "Close with what each agent delivered and what you did yourself.",
  ],
  split: [
    "Every agent gets its own independent subtask.",
    "Use one subagents_run call with assignments: [{ agent, task }, ...] so no two agents get the same task.",
    "Keep subtasks independent; merge the results yourself at the end.",
    "Report the outcome per agent.",
  ],
};

function agentLine(agent: SubagentConfig): string {
  const description = agent.description.replace(/\s+/g, " ").trim();
  const short = description.length > 90 ? `${description.slice(0, 89)}…` : description;
  return `- ${agent.id} (${agent.name}, ${agent.role}): ${short}`;
}

export function buildTeamPolicy(config: SubagentsConfig): string | null {
  const mode = config.routing.management;
  if (mode === "off") return null;
  const enabled = config.agents.filter((agent) => agent.enabled);
  if (enabled.length === 0) return null;

  const rules = MODE_RULES[mode];
  return [
    TEAM_POLICY_MARKER,
    `Management mode: ${mode}.`,
    "Configured subagents (use their id with the subagents_run tool):",
    ...enabled.slice(0, 16).map(agentLine),
    "Rules:",
    ...rules.map((rule) => `- ${rule}`),
    `- At most ${config.routing.maxParallel} runs execute at once; extra runs queue.`,
    "- Team notes are appended to .opencode/subagents.team.<group>.jsonl; read it when you need a teammate's decision.",
  ].join("\n");
}

interface ContextHookInput {
  agent?: unknown;
  system?: unknown[];
}

export interface Disposable {
  dispose(): Promise<void> | void;
}

export async function registerManagementPolicy(
  ctx: { session?: { hook?: (name: string, callback: (input: ContextHookInput) => void) => Promise<unknown> } },
  getConfig: () => SubagentsConfig,
): Promise<Disposable | undefined> {
  const hook = ctx.session?.hook;
  if (typeof hook !== "function") return undefined;

  const registration = await hook.call(ctx.session, "context", (input) => {
    const agent = typeof input.agent === "string" ? input.agent : "";
    if (agent.startsWith("subagent_")) return;
    if (!Array.isArray(input.system)) return;
    if (input.system.some((part) => {
      if (typeof part !== "object" || part === null) return false;
      const text = (part as { text?: unknown }).text;
      return typeof text === "string" && text.includes(TEAM_POLICY_MARKER);
    })) return;

    const policy = buildTeamPolicy(getConfig());
    if (!policy) return;
    input.system.push({ type: "text", text: policy } as never);
  });

  return registration as Disposable;
}
