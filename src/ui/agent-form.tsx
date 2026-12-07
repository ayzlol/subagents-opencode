/** @jsxImportSource @opentui/solid */
import { For, createSignal } from "solid-js";
import { useKeyboard } from "@opentui/solid";
import { ROLES, type ModelRef, type SubagentConfig } from "../config/types.js";
import {
  FORM_FIELDS,
  createFormState,
  moveActive,
  setFieldValue,
  setModel,
  toggleEnabled,
  type FormField,
  type FormState,
} from "./agent-form-state.js";
import { collectModelOptions } from "./model-catalog.js";

export interface AgentFormOptions {
  api: any;
  agent?: SubagentConfig;
  /** Returns an error message when saving failed; the form stays open in that case. */
  onSave: (agent: SubagentConfig) => Promise<string | void> | string | void;
  onCancel: () => void;
}

const FIELD_LABELS: Record<FormField, string> = {
  name: "Name",
  model: "Model",
  role: "Role",
  enabled: "Enabled",
  instructions: "Instructions",
};

function truncate(value: string, max: number): string {
  const flat = value.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

function fieldValue(state: FormState, field: FormField): string {
  if (field === "model") {
    const model = state.draft.model;
    if (!model) return "session default";
    return `${model.providerID}/${model.modelID}${model.variant ? ` (${model.variant})` : ""}`;
  }
  if (field === "enabled") return state.draft.enabled ? "on" : "off";
  if (field === "instructions") return state.draft.instructions ? truncate(state.draft.instructions, 52) : "(none)";
  const value = field === "name" ? state.draft.name : state.draft.role;
  return value || "(empty)";
}

function providerData(api: any): unknown {
  try {
    const provider = api?.state?.provider;
    return typeof provider === "function" ? provider() : provider;
  } catch {
    return undefined;
  }
}

function promptText(api: any, title: string, value = "", placeholder = ""): Promise<string | null> {
  return new Promise((resolve) => {
    api.ui.dialog.replace(() => (
      <api.ui.DialogPrompt
        title={title}
        value={value}
        placeholder={placeholder}
        onConfirm={(v: string) => {
          api.ui.dialog.clear();
          resolve(v);
        }}
        onCancel={() => {
          api.ui.dialog.clear();
          resolve(null);
        }}
      />
    ));
  });
}

function selectOption<T>(
  api: any,
  title: string,
  options: Array<{ title: string; value: T; description?: string }>,
): Promise<T | null> {
  return new Promise((resolve) => {
    api.ui.dialog.replace(() => (
      <api.ui.DialogSelect
        title={title}
        placeholder="Search"
        options={options}
        onSelect={(opt: any) => {
          api.ui.dialog.clear();
          resolve((opt?.value ?? null) as T | null);
        }}
      />
    ));
  });
}

function confirmDialog(api: any, title: string, message: string): Promise<boolean> {
  return new Promise((resolve) => {
    api.ui.dialog.replace(() => (
      <api.ui.DialogConfirm
        title={title}
        message={message}
        onConfirm={() => {
          api.ui.dialog.clear();
          resolve(true);
        }}
        onCancel={() => {
          api.ui.dialog.clear();
          resolve(false);
        }}
      />
    ));
  });
}

/**
 * Opens the GUI-like subagent editor in the V1 TUI. Renders a single form screen
 * when the host supports custom dialogs, and the same state as a select hub
 * otherwise.
 */
export function openAgentForm(options: AgentFormOptions): void {
  const { api } = options;
  const dialog = api?.ui?.dialog;
  if (!dialog) {
    options.onCancel();
    return;
  }

  const [state, setState] = createSignal<FormState>(createFormState(options.agent));

  const show = () => {
    if (typeof api?.ui?.Dialog === "function") showForm();
    else showHub();
  };

  const save = async () => {
    const error = await options.onSave(state().draft);
    if (error) {
      try {
        api.ui.toast({ title: "Subagents", message: String(error), variant: "error" });
      } catch {}
      show();
    }
  };

  const cancel = async () => {
    if (state().dirty) {
      const discard = await confirmDialog(api, "Discard changes?", "Close without saving?");
      if (!discard) {
        show();
        return;
      }
    }
    try {
      dialog.clear();
    } catch {}
    options.onCancel();
  };

  const editField = async (field: FormField) => {
    const current = state();
    if (field === "enabled") {
      setState(toggleEnabled(current));
      show();
      return;
    }
    if (field === "role") {
      const role = await selectOption<string>(api, "Role", ROLES.map((r) => ({ title: r, value: r })));
      if (role) setState(setFieldValue(state(), "role", role));
      show();
      return;
    }
    if (field === "model") {
      const models = collectModelOptions(providerData(api));
      if (models.length === 0) {
        const providerID = await promptText(api, "Provider ID", current.draft.model?.providerID ?? "", "provider");
        if (providerID === null) return show();
        const modelID = await promptText(api, "Model ID", current.draft.model?.modelID ?? "", "model");
        if (modelID === null) return show();
        if (providerID.trim() && modelID.trim()) {
          setState(setModel(state(), { providerID: providerID.trim(), modelID: modelID.trim() }));
        }
        show();
        return;
      }
      const picked = await selectOption<ModelRef>(
        api,
        "Model",
        models.map((m) => ({
          title: m.label,
          value: { providerID: m.providerID, modelID: m.modelID },
          description: m.name,
        })),
      );
      if (picked) setState(setModel(state(), picked));
      show();
      return;
    }
    const edited = await promptText(
      api,
      FIELD_LABELS[field],
      field === "instructions" ? current.draft.instructions : current.draft.name,
    );
    if (edited !== null) setState(setFieldValue(state(), field, edited));
    show();
  };

  const showForm = () => {
    const Form = () => {
      useKeyboard((key: any) => {
        const name = key?.name;
        if (name === "up") {
          setState(moveActive(state(), -1));
          show();
        } else if (name === "down") {
          setState(moveActive(state(), 1));
          show();
        } else if (name === "tab") {
          setState(moveActive(state(), key?.shift ? -1 : 1));
          show();
        } else if (name === "return" || name === "enter") {
          void editField(FORM_FIELDS[state().active] as FormField);
        } else if (name === "escape") {
          void cancel();
        } else if (key?.ctrl && name === "s") {
          void save();
        }
      });
      return (
        <api.ui.Dialog title="Subagent" onClose={() => void cancel()}>
          <box flexDirection="column">
            <For each={FORM_FIELDS}>
              {(field, index) => (
                <text>
                  {`${index() === state().active ? "›" : " "} ${FIELD_LABELS[field].padEnd(13)} ${fieldValue(state(), field)}`}
                </text>
              )}
            </For>
            <text> </text>
            <text>↑↓/tab move · enter edit · ctrl+s save · esc close</text>
          </box>
        </api.ui.Dialog>
      );
    };
    try {
      dialog.replace(() => <Form />);
    } catch {
      // Custom dialog JSX is not supported by this host; use the hub.
      dialog.clear();
      showHub();
    }
  };

  const showHub = () => {
    const snapshot = state();
    const rows: any[] = FORM_FIELDS.map((field) => ({
      title: FIELD_LABELS[field],
      value: field,
      description: fieldValue(snapshot, field),
    }));
    rows.push({ title: "Save", value: "__save__", description: "" });
    rows.push({ title: "Cancel", value: "__cancel__", description: "" });
    try {
      dialog.replace(() => (
        <api.ui.DialogSelect
          title="Subagent"
          placeholder="Search"
          options={rows}
          onSelect={(opt: any) => {
            if (opt?.value === "__cancel__") return void cancel();
            if (opt?.value === "__save__") return void save();
            return void editField(opt?.value as FormField);
          }}
        />
      ));
    } catch {
      options.onCancel();
    }
  };

  show();
}
