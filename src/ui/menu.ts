import { ROLE_PRESETS } from "../config/defaults.js";
import {
  SUMMARY_LIMIT,
  modelLabel,
  slugify,
  type ModelRef,
  type Role,
  type RouteCandidate,
  type RoutingMode,
  type RunRecord,
  type SubagentConfig,
  type SubagentsConfig,
} from "../config/types.js";
import { pickModel } from "./model-picker.js";

type RpcResult = {
  ok: boolean;
  error?: string;
  config?: SubagentsConfig;
  path?: string;
  exists?: boolean;
  runs?: RunRecord[];
  cleared?: RunRecord[];
  suggested?: string | null;
  candidates?: RouteCandidate[];
  source?: string;
};

type RpcClient = {
  configGet: (input: Record<string, never>) => Promise<unknown>;
  configReload: (input: Record<string, never>) => Promise<unknown>;
  agentSave: (input: { agent: SubagentConfig }) => Promise<unknown>;
  agentDelete: (input: { id: string }) => Promise<unknown>;
  agentToggle: (input: { id: string; enabled: boolean }) => Promise<unknown>;
  routingSet: (input: {
    mode?: RoutingMode;
    maxParallel?: number;
    keepSessions?: boolean;
    routerModel?: ModelRef | null;
  }) => Promise<unknown>;
  routeSuggest: (input: { task: string }) => Promise<unknown>;
  runStart: (input: {
    task: string;
    agentIDs: string[];
    parentSessionID?: string;
    mode?: "manual" | "auto";
  }) => Promise<unknown>;
  runList: (input: { parentSessionID?: string }) => Promise<unknown>;
  runClear: (input: Record<string, never>) => Promise<unknown>;
};

type MenuContext = {
  ui: {
    dialog: {
      alert: (options: { title: string; message: string }) => Promise<void>;
      confirm: (options: {
        title: string;
        message: string;
        label?: { confirm?: string; cancel?: string };
      }) => Promise<boolean | undefined>;
      prompt: (options: {
        title: string;
        description?: string;
        placeholder?: string;
        value?: string;
      }) => Promise<string | undefined>;
      select: <Value>(options: {
        title: string;
        placeholder?: string;
        options: readonly {
          title: string;
          value: Value;
          description?: string;
          category?: string;
          disabled?: boolean;
        }[];
        current?: Value;
        search?: (query: string, options: readonly { title: string; value: Value; description?: string; category?: string; disabled?: boolean }[]) => readonly { title: string; value: Value; description?: string; category?: string; disabled?: boolean }[];
      }) => Promise<Value | undefined>;
    };
    toast: {
      show: (options: {
        title?: string;
        message: string;
        variant?: "info" | "success" | "warning" | "error";
        duration?: number;
      }) => void;
    };
    panel: {
      open: (name: string, options?: { presentation?: "panel" | "fullscreen" }) => boolean;
    };
    router: {
      current: () => { type: string; sessionID?: string };
    };
  };
  data: {
    location: {
      default: () => unknown;
      model: {
        sync: (location: unknown) => Promise<void>;
        list: (location: unknown) => unknown[] | undefined;
      };
      provider: {
        sync: (location: unknown) => Promise<void>;
        list: (location: unknown) => unknown[] | undefined;
      };
    };
  };
  location?: unknown;
};

export type MenuDeps = {
  api: RpcClient;
  getConfig: () => SubagentsConfig | undefined;
  setConfig: (config: SubagentsConfig | undefined) => void;
  getRuns: () => RunRecord[];
  setRuns: (runs: RunRecord[]) => void;
  refresh: () => Promise<void>;
};

const ROLE_ORDER: Role[] = ["research", "debug", "code-review", "testing", "custom"];

function asResult(value: unknown): RpcResult {
  if (typeof value !== "object" || value === null) return { ok: false, error: "Invalid response." };
  return value as RpcResult;
}

async function callRpc(
  context: MenuContext,
  label: string,
  fn: () => Promise<unknown>,
): Promise<RpcResult | undefined> {
  try {
    const result = asResult(await fn());
    if (!result.ok) {
      await context.ui.dialog.alert({
        title: label,
        message: result.error ?? "The request failed.",
      });
      return undefined;
    }
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await context.ui.dialog.alert({ title: label, message });
    return undefined;
  }
}

function truncate(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

function agentStatus(agent: SubagentConfig): string {
  return agent.enabled ? "●" : "○";
}

function ensureConfig(config: SubagentsConfig | undefined): SubagentsConfig | undefined {
  return config && Array.isArray(config.agents) ? config : undefined;
}

function uniqueAgentID(base: string, config: SubagentsConfig): string {
  const existing = new Set(config.agents.map((agent) => agent.id));
  if (!existing.has(base)) return base;
  for (let i = 2; i < 1000; i += 1) {
    const candidate = `${base}-${i}`;
    if (!existing.has(candidate)) return candidate;
  }
  return `${base}-${Date.now()}`;
}

function formatCandidate(candidate: RouteCandidate, config: SubagentsConfig | undefined): string {
  const agent = config?.agents.find((item) => item.id === candidate.id);
  const model = agent ? modelLabel(agent.model) : "unknown model";
  const reasons = candidate.reasons.length > 0 ? candidate.reasons.join(", ") : "no reasons";
  return `${candidate.name} (${candidate.score}) — ${model} — ${reasons}`;
}

async function promptText(
  context: MenuContext,
  options: { title: string; description?: string; placeholder?: string; value?: string; required?: boolean },
): Promise<string | undefined> {
  while (true) {
    const value = await context.ui.dialog.prompt({
      title: options.title,
      description: options.description,
      placeholder: options.placeholder,
      value: options.value,
    });
    if (value === undefined) return undefined;
    if (!options.required) return value;
    if (value.trim().length > 0) return value.trim();
    await context.ui.dialog.alert({
      title: options.title,
      message: "This field is required.",
    });
  }
}

async function promptKeywords(context: MenuContext, current: string[]): Promise<string[] | undefined> {
  const value = await context.ui.dialog.prompt({
    title: "Keywords",
    description: "Comma-separated keywords used for routing suggestions.",
    placeholder: "research, docs, compare",
    value: current.join(", "),
  });
  if (value === undefined) return undefined;
  return value
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0);
}

async function pickRole(context: MenuContext, current?: Role): Promise<Role | undefined> {
  const selected = await context.ui.dialog.select<Role>({
    title: "Select role",
    placeholder: "Choose a role",
    options: ROLE_ORDER.map((role) => ({
      title: role,
      value: role,
      description: ROLE_PRESETS[role].description,
    })),
    current,
  });
  return selected;
}

async function saveAgent(
  context: MenuContext,
  deps: MenuDeps,
  agent: SubagentConfig,
  successMessage: string,
): Promise<boolean> {
  const result = await callRpc(context, "Save subagent", () => deps.api.agentSave({ agent }));
  if (!result) return false;
  if (result.config) deps.setConfig(result.config);
  await deps.refresh();
  context.ui.toast.show({ message: successMessage, variant: "success" });
  return true;
}

async function editAgent(context: MenuContext, deps: MenuDeps, agentID: string): Promise<void> {
  while (true) {
    const config = ensureConfig(deps.getConfig());
    if (!config) {
      await context.ui.dialog.alert({ title: "Subagents", message: "Configuration is not available." });
      return;
    }
    const agent = config.agents.find((item) => item.id === agentID);
    if (!agent) return;

    const action = await context.ui.dialog.select<string>({
      title: `${agent.name}`,
      placeholder: "Choose an action",
      options: [
        { title: "Edit model", value: "model", description: modelLabel(agent.model) },
        { title: "Edit role", value: "role", description: agent.role },
        { title: "Edit instructions", value: "instructions", description: truncate(agent.instructions || "No instructions", 60) },
        { title: "Edit keywords", value: "keywords", description: agent.keywords.join(", ") || "No keywords" },
        { title: "Edit description", value: "description", description: truncate(agent.description, 60) },
        { title: "Rename", value: "rename", description: agent.name },
        { title: agent.enabled ? "Disable" : "Enable", value: "toggle", description: agent.enabled ? "Stop using this subagent" : "Allow this subagent to run" },
        { title: "Delete", value: "delete", description: "Remove this subagent" },
        { title: "Back", value: "back", description: "Return to subagent list" },
      ],
    });
    if (action === undefined || action === "back") return;

    if (action === "model") {
      const picked = await pickModel(context as unknown as Parameters<typeof pickModel>[0], agent.model);
      if (picked === undefined) continue;
      await saveAgent(context, deps, { ...agent, model: picked, updatedAt: agent.updatedAt }, "Subagent model updated.");
      continue;
    }

    if (action === "role") {
      const role = await pickRole(context, agent.role);
      if (role === undefined) continue;
      const preset = ROLE_PRESETS[role];
      const shouldApplyPreset = await context.ui.dialog.confirm({
        title: "Apply role preset",
        message: "Replace description, instructions, and keywords with the selected role preset?",
        label: { confirm: "Apply preset", cancel: "Keep current" },
      });
      if (shouldApplyPreset === undefined) continue;
      const next: SubagentConfig = shouldApplyPreset
        ? { ...agent, role, description: preset.description, instructions: preset.instructions, keywords: [...preset.keywords] }
        : { ...agent, role };
      await saveAgent(context, deps, next, "Subagent role updated.");
      continue;
    }

    if (action === "instructions") {
      const value = await promptText(context, {
        title: "Instructions",
        description: "Extra instructions appended to this subagent's system prompt.",
        placeholder: "Leave blank for no extra instructions",
        value: agent.instructions,
        required: false,
      });
      if (value === undefined) continue;
      await saveAgent(context, deps, { ...agent, instructions: value }, "Subagent instructions updated.");
      continue;
    }

    if (action === "keywords") {
      const keywords = await promptKeywords(context, agent.keywords);
      if (keywords === undefined) continue;
      await saveAgent(context, deps, { ...agent, keywords }, "Subagent keywords updated.");
      continue;
    }

    if (action === "description") {
      const value = await promptText(context, {
        title: "Description",
        description: "Short description shown in menus and routing.",
        value: agent.description,
        required: true,
      });
      if (value === undefined) continue;
      await saveAgent(context, deps, { ...agent, description: value }, "Subagent description updated.");
      continue;
    }

    if (action === "rename") {
      const value = await promptText(context, {
        title: "Rename subagent",
        description: "The subagent ID stays the same.",
        value: agent.name,
        required: true,
      });
      if (value === undefined) continue;
      await saveAgent(context, deps, { ...agent, name: value }, "Subagent renamed.");
      continue;
    }

    if (action === "toggle") {
      const result = await callRpc(context, "Update subagent", () =>
        deps.api.agentToggle({ id: agent.id, enabled: !agent.enabled }),
      );
      if (!result) continue;
      if (result.config) deps.setConfig(result.config);
      await deps.refresh();
      context.ui.toast.show({
        message: agent.enabled ? "Subagent disabled." : "Subagent enabled.",
        variant: "success",
      });
      continue;
    }

    if (action === "delete") {
      const confirmed = await context.ui.dialog.confirm({
        title: "Delete subagent",
        message: `Delete ${agent.name}? This cannot be undone.`,
        label: { confirm: "Delete", cancel: "Cancel" },
      });
      if (confirmed !== true) continue;
      const result = await callRpc(context, "Delete subagent", () => deps.api.agentDelete({ id: agent.id }));
      if (!result) continue;
      if (result.config) deps.setConfig(result.config);
      await deps.refresh();
      context.ui.toast.show({ message: "Subagent deleted.", variant: "success" });
      return;
    }
  }
}

async function manageAgents(context: MenuContext, deps: MenuDeps): Promise<void> {
  while (true) {
    const config = ensureConfig(deps.getConfig());
    if (!config) {
      await context.ui.dialog.alert({ title: "Subagents", message: "Configuration is not available." });
      return;
    }
    if (config.agents.length === 0) {
      await context.ui.dialog.alert({ title: "Subagents", message: "No subagents configured yet." });
      return;
    }

    const selected = await context.ui.dialog.select<string>({
      title: "Manage subagents",
      placeholder: "Select a subagent",
      options: config.agents.map((agent) => ({
        title: `${agentStatus(agent)} ${agent.name}`,
        value: agent.id,
        description: `${agent.role} — ${modelLabel(agent.model)}`,
      })),
    });
    if (selected === undefined) return;
    await editAgent(context, deps, selected);
  }
}

export async function createAgentFlow(context: MenuContext, deps: MenuDeps): Promise<void> {
  const config = ensureConfig(deps.getConfig());
  if (!config) {
    await context.ui.dialog.alert({ title: "Create subagent", message: "Configuration is not available." });
    return;
  }

  const name = await promptText(context, {
    title: "Subagent name",
    description: "A short name for this subagent.",
    placeholder: "Docs researcher",
    required: true,
  });
  if (name === undefined) return;

  const role = await pickRole(context, "research");
  if (role === undefined) return;
  const preset = ROLE_PRESETS[role];

  const model = await pickModel(context as unknown as Parameters<typeof pickModel>[0], null);
  if (model === undefined) return;

  const description = await promptText(context, {
    title: "Description",
    description: "Short description shown in menus and routing.",
    value: preset.description,
    required: true,
  });
  if (description === undefined) return;

  const instructions = await promptText(context, {
    title: "Instructions",
    description: "Extra instructions appended to this subagent's system prompt.",
    value: preset.instructions,
    required: false,
  });
  if (instructions === undefined) return;

  const keywords = await promptKeywords(context, preset.keywords);
  if (keywords === undefined) return;

  const id = uniqueAgentID(slugify(name), config);
  const now = new Date().toISOString();
  const agent: SubagentConfig = {
    id,
    name,
    role,
    description,
    enabled: true,
    model,
    instructions,
    keywords,
    capabilities: { deniedSkills: [], deniedMcp: [], deniedPlugins: [] },
    createdAt: now,
    updatedAt: now,
  };

  const confirmed = await context.ui.dialog.confirm({
    title: "Create subagent",
    message: `Create ${name} (${role}, ${modelLabel(model)})?`,
    label: { confirm: "Create", cancel: "Cancel" },
  });
  if (confirmed !== true) return;

  await saveAgent(context, deps, agent, "Subagent created.");
}

export async function listAgents(context: MenuContext, deps: MenuDeps): Promise<void> {
  const config = ensureConfig(deps.getConfig());
  if (!config) {
    await context.ui.dialog.alert({ title: "Subagents", message: "Configuration is not available." });
    return;
  }
  if (config.agents.length === 0) {
    await context.ui.dialog.alert({ title: "Subagents", message: "No subagents configured yet." });
    return;
  }
  const lines = config.agents
    .map((agent) => `${agentStatus(agent)} ${agent.name} — ${agent.role} — ${modelLabel(agent.model)}`)
    .join("\n");
  await context.ui.dialog.alert({ title: "Subagents", message: lines });
}

async function routingSettings(context: MenuContext, deps: MenuDeps): Promise<void> {
  while (true) {
    const config = ensureConfig(deps.getConfig());
    if (!config) {
      await context.ui.dialog.alert({ title: "Routing", message: "Configuration is not available." });
      return;
    }

    const action = await context.ui.dialog.select<string>({
      title: "Routing settings",
      placeholder: "Choose a setting",
      options: [
        { title: "Mode", value: "mode", description: config.routing.mode },
        { title: "Max parallel", value: "maxParallel", description: String(config.routing.maxParallel) },
        {
          title: "Keep finished sessions",
          value: "keepSessions",
          description: config.routing.keepSessions ? "Enabled" : "Disabled",
        },
        { title: "Back", value: "back", description: "Return to main menu" },
      ],
    });
    if (action === undefined || action === "back") return;

    if (action === "mode") {
      const mode = await context.ui.dialog.select<RoutingMode>({
        title: "Routing mode",
        options: [
          { title: "off", value: "off", description: "Disable routing suggestions and auto-dispatch" },
          { title: "suggest", value: "suggest", description: "Suggest a subagent before running" },
          { title: "auto", value: "auto", description: "Dispatch automatically when a suggestion exists" },
        ],
        current: config.routing.mode,
      });
      if (mode === undefined) continue;
      const result = await callRpc(context, "Routing", () => deps.api.routingSet({ mode }));
      if (!result) continue;
      if (result.config) deps.setConfig(result.config);
      await deps.refresh();
      context.ui.toast.show({ message: `Routing mode set to ${mode}.`, variant: "success" });
      continue;
    }

    if (action === "maxParallel") {
      const selected = await context.ui.dialog.select<number>({
        title: "Max parallel",
        options: [1, 2, 3, 4].map((value) => ({
          title: String(value),
          value,
          description: value === 1 ? "Run one subagent at a time" : `Run up to ${value} subagents at once`,
        })),
        current: config.routing.maxParallel,
      });
      if (selected === undefined) continue;
      const result = await callRpc(context, "Routing", () => deps.api.routingSet({ maxParallel: selected }));
      if (!result) continue;
      if (result.config) deps.setConfig(result.config);
      await deps.refresh();
      context.ui.toast.show({ message: `Max parallel set to ${selected}.`, variant: "success" });
      continue;
    }

    if (action === "keepSessions") {
      const selected = await context.ui.dialog.select<boolean>({
        title: "Keep finished sessions",
        options: [
          { title: "Enabled", value: true, description: "Keep finished child sessions for inspection" },
          { title: "Disabled", value: false, description: "Remove finished child sessions" },
        ],
        current: config.routing.keepSessions,
      });
      if (selected === undefined) continue;
      const result = await callRpc(context, "Routing", () => deps.api.routingSet({ keepSessions: selected }));
      if (!result) continue;
      if (result.config) deps.setConfig(result.config);
      await deps.refresh();
      context.ui.toast.show({
        message: selected ? "Finished sessions will be kept." : "Finished sessions will not be kept.",
        variant: "success",
      });
    }
  }
}

async function selectAgentsManually(context: MenuContext, config: SubagentsConfig): Promise<string[] | undefined> {
  const enabled = config.agents.filter((agent) => agent.enabled);
  if (enabled.length === 0) {
    await context.ui.dialog.alert({
      title: "Run subagent",
      message: "No enabled subagents are available. Create or enable a subagent first.",
    });
    return undefined;
  }

  const selected: string[] = [];
  while (true) {
    const remaining = enabled.filter((agent) => !selected.includes(agent.id));
    if (remaining.length === 0) break;

    const pick = await context.ui.dialog.select<string>({
      title: selected.length === 0 ? "Select subagent" : "Select another subagent",
      placeholder: "Choose a subagent",
      options: remaining.map((agent) => ({
        title: agent.name,
        value: agent.id,
        description: `${agent.role} — ${modelLabel(agent.model)}`,
      })),
    });
    if (pick === undefined) return undefined;
    selected.push(pick);

    const addAnother = await context.ui.dialog.confirm({
      title: "Add another subagent?",
      message: "Do you want to add another subagent to this run?",
      label: { confirm: "Add another", cancel: "Continue" },
    });
    if (addAnother !== true) break;
  }

  if (selected.length === 0) {
    await context.ui.dialog.alert({ title: "Run subagent", message: "Select at least one subagent." });
    return undefined;
  }
  return selected;
}

function currentParentSessionID(context: MenuContext): string | undefined {
  const route = context.ui.router.current();
  if (route.type === "session" && typeof route.sessionID === "string" && route.sessionID.length > 0) {
    return route.sessionID;
  }
  return undefined;
}

async function dispatchRun(
  context: MenuContext,
  deps: MenuDeps,
  task: string,
  agentIDs: string[],
  mode: "manual" | "auto",
): Promise<void> {
  const parentSessionID = currentParentSessionID(context);
  const result = await callRpc(context, "Run subagent", () =>
    deps.api.runStart({
      task,
      agentIDs,
      ...(parentSessionID ? { parentSessionID } : {}),
      mode,
    }),
  );
  if (!result) return;
  if (result.config) deps.setConfig(result.config);
  await deps.refresh();
  const count = Array.isArray(result.runs) ? result.runs.length : agentIDs.length;
  context.ui.toast.show({
    message: `${count} subagent run${count === 1 ? "" : "s"} queued.`,
    variant: "success",
  });
}

export async function runFlow(context: MenuContext, deps: MenuDeps, presetTask?: string): Promise<void> {
  const config = ensureConfig(deps.getConfig());
  if (!config) {
    await context.ui.dialog.alert({ title: "Run subagent", message: "Configuration is not available." });
    return;
  }

  let task = presetTask?.trim() ?? "";
  if (!task) {
    const prompted = await promptText(context, {
      title: "Run a task",
      description: "Describe the task for the subagent.",
      placeholder: "Investigate why the login test is flaky",
      required: true,
    });
    if (prompted === undefined) return;
    task = prompted.trim();
  }
  if (!task) return;

  const routingMode = config.routing.mode;
  if (routingMode === "suggest" || routingMode === "auto") {
    const suggestionResult = await callRpc(context, "Route suggestion", () => deps.api.routeSuggest({ task }));
    if (suggestionResult) {
      const suggestedID = typeof suggestionResult.suggested === "string" ? suggestionResult.suggested : null;
      const candidates = Array.isArray(suggestionResult.candidates) ? suggestionResult.candidates : [];
      const suggested = suggestedID ? config.agents.find((agent) => agent.id === suggestedID && agent.enabled) : undefined;

      if (routingMode === "auto" && suggested) {
        await dispatchRun(context, deps, task, [suggested.id], "auto");
        return;
      }

      if (routingMode === "suggest" && suggested) {
        const candidateText = candidates.length > 0
          ? candidates.slice(0, 3).map((candidate) => formatCandidate(candidate, config)).join(" | ")
          : suggested.name;
        const choice = await context.ui.dialog.select<string>({
          title: "Suggested subagent",
          placeholder: "Confirm or choose manually",
          options: [
            {
              title: `Use ${suggested.name}`,
              value: "use",
              description: truncate(candidateText, 110),
            },
            {
              title: "Pick manually",
              value: "manual",
              description: "Choose one or more subagents yourself",
            },
            {
              title: "Cancel",
              value: "cancel",
              description: "Do not run this task",
            },
          ],
        });
        if (choice === undefined || choice === "cancel") return;
        if (choice === "use") {
          await dispatchRun(context, deps, task, [suggested.id], "auto");
          return;
        }
        // manual fallthrough
      }
      // auto with no suggestion, or suggest chose manual: fall through to manual selection
    } else {
      // routeSuggest failed and already alerted; fall back to manual only if user wants? Better fall through to manual.
    }
  }

  const manualIDs = await selectAgentsManually(context, config);
  if (manualIDs === undefined) return;
  await dispatchRun(context, deps, task, manualIDs, "manual");
}

export async function openMainMenu(context: MenuContext, deps: MenuDeps): Promise<void> {
  while (true) {
    const config = ensureConfig(deps.getConfig());
    const agentCount = config?.agents.length ?? 0;
    const routingMode = config?.routing.mode ?? "suggest";

    const action = await context.ui.dialog.select<string>({
      title: "Subagents",
      placeholder: "Choose an action",
      options: [
        { title: `Manage subagents (${agentCount})`, value: "manage", description: "Create, edit, enable, or delete subagents" },
        { title: "Run a task", value: "run", description: "Dispatch a task to one or more subagents" },
        { title: "Create subagent", value: "create", description: "Add a new model-assigned subagent" },
        { title: `Routing: ${routingMode}`, value: "routing", description: "Change routing mode and run limits" },
        { title: "Live status panel", value: "status", description: "Open the subagent run status panel" },
        { title: "Clear finished runs", value: "clearRuns", description: "Remove completed, failed, and cancelled runs from the panel" },
        { title: "Reload config", value: "reload", description: "Reload .opencode/subagents.json from disk" },
      ],
    });

    if (action === undefined) return;

    if (action === "manage") {
      await manageAgents(context, deps);
      continue;
    }
    if (action === "run") {
      await runFlow(context, deps);
      continue;
    }
    if (action === "create") {
      await createAgentFlow(context, deps);
      continue;
    }
    if (action === "routing") {
      await routingSettings(context, deps);
      continue;
    }
    if (action === "status") {
      const opened = context.ui.panel.open("subagents.runs");
      if (!opened) {
        context.ui.toast.show({
          message: "Open a session to view live subagent status.",
          variant: "info",
        });
      }
      return;
    }
    if (action === "clearRuns") {
      const result = await callRpc(context, "Clear runs", () => deps.api.runClear({}));
      if (!result) continue;
      await deps.refresh();
      const count = Array.isArray(result.cleared) ? result.cleared.length : 0;
      context.ui.toast.show({
        message: count === 0 ? "No finished runs to clear." : `${count} run${count === 1 ? "" : "s"} cleared.`,
        variant: "success",
      });
      continue;
    }
    if (action === "reload") {
      const result = await callRpc(context, "Reload config", () => deps.api.configReload({}));
      if (!result) continue;
      if (result.config) deps.setConfig(result.config);
      await deps.refresh();
      context.ui.toast.show({ message: "Configuration reloaded.", variant: "success" });
    }
  }
}

