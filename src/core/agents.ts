import { agentIDFor, toSdkModel, type SubagentConfig, type SubagentsConfig } from "../config/types.js";

interface AgentEditor {
  get(id: string): unknown;
  update(id: string, updater: (draft: Record<string, unknown>) => void): void;
  remove(id: string): void;
}

interface AgentTransformContext {
  agent: {
    transform: (callback: (editor: AgentEditor) => void) => Promise<unknown>;
  };
}

export interface AgentRegistrationState {
  registeredIDs: Set<string>;
}

/**
 * Builds the system prompt for a generated subagent.
 *
 * The rules are wrapped in a clearly marked block and framed as mandatory so
 * the model follows them instead of treating them as optional background.
 * An agent without rules gets no system prompt at all.
 */
export function buildAgentSystemPrompt(
  agent: Pick<SubagentConfig, "name" | "role" | "instructions">,
): string {
  const rules = agent.instructions.trim();
  if (!rules) return "";
  return [
    `You are ${agent.name}, a ${agent.role} subagent.`,
    "",
    "The rules below are mandatory. Follow them in every response and every tool call.",
    "They take precedence over your default habits and over any earlier guidance.",
    "When a rule conflicts with what you would normally do, the rule wins.",
    "",
    "<rules>",
    rules,
    "</rules>",
  ].join("\n");
}

export interface PermissionRule {
  action: string;
  resource: string;
  effect: "allow" | "deny" | "ask";
}

/** Deny rules for the skills, MCP servers, and plugins disabled for an agent. */
export function capabilityPermissionRules(agent: SubagentConfig): PermissionRule[] {
  const caps = agent.capabilities ?? { deniedSkills: [], deniedMcp: [], deniedPlugins: [] };
  const rules: PermissionRule[] = [];
  for (const skill of caps.deniedSkills ?? []) {
    rules.push({ action: "skill", resource: skill, effect: "deny" });
    rules.push({ action: "skill.use", resource: skill, effect: "deny" });
  }
  for (const server of caps.deniedMcp ?? []) {
    rules.push({ action: "mcp.use", resource: server, effect: "deny" });
    rules.push({ action: "mcp", resource: server, effect: "deny" });
    rules.push({ action: "tool.use", resource: server, effect: "deny" });
  }
  for (const plugin of caps.deniedPlugins ?? []) {
    rules.push({ action: "plugin.use", resource: plugin, effect: "deny" });
    rules.push({ action: "plugin", resource: plugin, effect: "deny" });
    rules.push({ action: "tool.use", resource: plugin, effect: "deny" });
  }
  return rules;
}

function applyAgent(draft: Record<string, unknown>, agent: SubagentConfig) {
  draft.name = agent.name;
  draft.description = agent.description;
  draft.mode = "subagent";
  draft.system = buildAgentSystemPrompt(agent);
  draft.hidden = false;
  draft.model = toSdkModel(agent.model);

  const deny = capabilityPermissionRules(agent);
  if (deny.length > 0) {
    const existing = Array.isArray(draft.permissions) ? (draft.permissions as PermissionRule[]) : [];
    // Drop rules we previously appended so repeated reloads stay idempotent.
    const base = existing.filter(
      (rule) => !(rule && typeof rule === "object" && (rule as PermissionRule).effect === "deny" && deny.some((next) => next.action === (rule as PermissionRule).action && next.resource === (rule as PermissionRule).resource)),
    );
    draft.permissions = [...base, ...deny];
  }
}

/**
 * Registers one agent transform that reads the current config through the
 * getter. Call `ctx.agent.reload()` after the config changes; never register
 * this twice.
 */
export async function registerSubagentsTransform(
  ctx: AgentTransformContext,
  getConfig: () => SubagentsConfig,
  state: AgentRegistrationState,
): Promise<{ dispose(): Promise<void> }> {
  return (await ctx.agent.transform((editor) => {
    const config = getConfig();
    const nextIDs = new Set(
      config.agents.filter((agent) => agent.enabled).map((agent) => agentIDFor(agent.id)),
    );

    for (const id of state.registeredIDs) {
      if (!nextIDs.has(id)) {
        editor.remove(id);
      }
    }

    for (const agent of config.agents) {
      const generatedID = agentIDFor(agent.id);
      if (!agent.enabled) {
        if (state.registeredIDs.has(generatedID)) {
          editor.remove(generatedID);
          state.registeredIDs.delete(generatedID);
        }
        continue;
      }

      editor.update(generatedID, (draft) => {
        applyAgent(draft, agent);
      });
      state.registeredIDs.add(generatedID);
    }

    for (const id of [...state.registeredIDs]) {
      if (!nextIDs.has(id)) state.registeredIDs.delete(id);
    }
  })) as { dispose(): Promise<void> };
}
