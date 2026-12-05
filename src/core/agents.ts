import { agentIDFor, type ModelRef, type SubagentConfig, type SubagentsConfig } from "../config/types.js";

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

function toSdkModel(model: ModelRef | null): { providerID: string; id: string; variant?: string } | undefined {
  if (!model) return undefined;
  return {
    providerID: model.providerID,
    id: model.modelID,
    ...(model.variant ? { variant: model.variant } : {}),
  };
}

function applyAgent(draft: Record<string, unknown>, agent: SubagentConfig) {
  draft.name = agent.name;
  draft.description = agent.description;
  draft.mode = "subagent";
  draft.system = agent.instructions;
  draft.hidden = false;
  draft.model = toSdkModel(agent.model);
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
