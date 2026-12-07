import { createAgent } from "../config/defaults.js";
import { ROLES, type ModelRef, type Role, type SubagentConfig } from "../config/types.js";

/** Fields shown in the GUI-like V1 form, in focus order. Keywords is intentionally absent. */
export const FORM_FIELDS = ["name", "model", "role", "enabled", "instructions"] as const;
export type FormField = (typeof FORM_FIELDS)[number];

export interface FormState {
  draft: SubagentConfig;
  original: SubagentConfig;
  active: number;
  editing: boolean;
  dirty: boolean;
}

function copyAgent(agent: SubagentConfig): SubagentConfig {
  return { ...agent, model: agent.model ? { ...agent.model } : null };
}

function computeDirty(draft: SubagentConfig, original: SubagentConfig): boolean {
  return (
    draft.name !== original.name ||
    draft.role !== original.role ||
    draft.enabled !== original.enabled ||
    draft.instructions !== original.instructions ||
    JSON.stringify(draft.model) !== JSON.stringify(original.model)
  );
}

function withDraft(state: FormState, draft: SubagentConfig): FormState {
  return { ...state, draft, dirty: computeDirty(draft, state.original) };
}

export function createFormState(agent?: SubagentConfig): FormState {
  const draft = agent
    ? copyAgent(agent)
    : createAgent({ id: `agent_${Date.now().toString(36)}`, name: "New subagent", role: "custom" });
  return { draft, original: copyAgent(draft), active: 0, editing: false, dirty: false };
}

export function moveActive(state: FormState, delta: number): FormState {
  const count = FORM_FIELDS.length;
  const active = (((state.active + delta) % count) + count) % count;
  return { ...state, active };
}

export function beginEdit(state: FormState): FormState {
  return { ...state, editing: true };
}

export function endEdit(state: FormState): FormState {
  return { ...state, editing: false };
}

/**
 * Applies a text value to the fields edited as text (name, role, instructions).
 * `model` and `enabled` have dedicated transitions (`setModel`, `toggleEnabled`)
 * and are intentionally ignored here.
 */
export function setFieldValue(state: FormState, field: FormField, value: string): FormState {
  if (field === "name" || field === "instructions") {
    return withDraft(state, { ...state.draft, [field]: value.trim() });
  }
  if (field === "role") {
    const role = value.trim() as Role;
    if (!ROLES.includes(role)) return state;
    return withDraft(state, { ...state.draft, role });
  }
  return state;
}

export function toggleEnabled(state: FormState): FormState {
  return withDraft(state, { ...state.draft, enabled: !state.draft.enabled });
}

export function setModel(state: FormState, model: ModelRef | null): FormState {
  return withDraft(state, { ...state.draft, model: model ? { ...model } : null });
}

export function isDirty(state: FormState): boolean {
  return computeDirty(state.draft, state.original);
}
