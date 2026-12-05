import { Plugin } from "@opencode/plugin";
import { ConfigStore } from "./config/store.js";
import { createEmptyConfig } from "./config/defaults.js";
import { ConfigError, mergeAgent, parseAgent, parseConfig } from "./config/validate.js";
import { type SubagentConfig, type SubagentsConfig } from "./config/types.js";
import { registerSubagentsTransform, type AgentRegistrationState } from "./core/agents.js";
import { resolveAgent, suggestRoute, suggestRouteWithOptionalLLM } from "./core/router.js";
import { Runner } from "./core/runner.js";
import { registerSubagentsTool } from "./server/tool.js";
import { registerManagementPolicy } from "./server/policy.js";
import { Subagents } from "./rpc.js";

type UnknownRecord = Record<string, unknown>;

interface RpcEvents {
  emit: (name: "runsChanged" | "configChanged" | "notice", data: UnknownRecord) => Promise<void>;
}

function asRecord(value: unknown): UnknownRecord {
  return typeof value === "object" && value !== null ? (value as UnknownRecord) : {};
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is string => typeof entry === "string");
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) return error.message;
  if (typeof error === "string" && error.trim().length > 0) return error;
  return "Unknown error.";
}

function configErrorPayload(error: unknown): { error: string; errors: string[] } {
  if (error instanceof ConfigError) {
    return { error: error.message, errors: error.errors };
  }
  return { error: errorMessage(error), errors: [errorMessage(error)] };
}

function listData(result: unknown): any[] {
  if (Array.isArray(result)) return result;
  const data = (result as { data?: unknown } | null)?.data;
  return Array.isArray(data) ? data : [];
}

function errorText(error: unknown): string {
  return error instanceof Error && error.message.trim() ? error.message : String(error ?? "unknown error");
}

async function catalogPart(call: () => Promise<unknown>): Promise<{ items: any[]; error?: string }> {
  try {
    return { items: listData(await call()) };
  } catch (error) {
    return { items: [], error: errorText(error) };
  }
}

export default Plugin.define({
  id: "opencode-subagents",
  async setup(ctx) {
    const configPath = typeof ctx.options.configPath === "string" ? ctx.options.configPath : undefined;
    const store = new ConfigStore(ctx.location.directory, configPath);

    let currentConfig: SubagentsConfig = createEmptyConfig();
    let configExists = false;
    let configError: string | undefined;
    let rpcEvents: RpcEvents | undefined;

    const emitNotice = async (title: string, message: string, variant = "error") => {
      try {
        await rpcEvents?.emit("notice", { title, message, variant });
      } catch {
        // Ignore notice delivery failures.
      }
    };

    const emitConfigChanged = async () => {
      try {
        await rpcEvents?.emit("configChanged", { config: currentConfig });
      } catch {
        // Ignore event delivery failures.
      }
    };

    const getConfig = () => currentConfig;
    const agentState: AgentRegistrationState = { registeredIDs: new Set<string>() };

    const blockedByConfigError = (): { ok: false; error: string } | undefined =>
      configError
        ? {
            ok: false,
            error:
              "The configuration file could not be parsed. Fix or remove it, then reload the configuration.",
          }
        : undefined;

    const applyCurrentAgents = async () => {
      await ctx.agent.reload();
    };

    const setCurrentConfig = (config: SubagentsConfig, exists: boolean) => {
      currentConfig = config;
      configExists = exists;
      configError = undefined;
    };

    try {
      const loaded = await store.load();
      setCurrentConfig(loaded.config, loaded.exists);
    } catch (error) {
      currentConfig = createEmptyConfig();
      configExists = false;
      configError = configErrorPayload(error).error;
    }

    const agentRegistration = (await registerSubagentsTransform(
      ctx,
      getConfig,
      agentState,
    )) as { dispose(): Promise<void> };
    await ctx.agent.reload();

    const runner = new Runner({
      host: {
        subscribeEvents: (opts) => ctx.event.subscribe({ types: opts.types, signal: opts.signal } as any) as any,
        createSession: async (input) => {
          const s = await (ctx as any).session.create(input);
          return { id: s.id, model: (s as any)?.model };
        },
        getSession: async (input) => {
          try { return await (ctx as any).session.get(input); } catch { return undefined; }
        },
        promptSession: async (input) => { await (ctx as any).session.prompt(input); },
        waitSession: async (input) => { await (ctx as any).session.wait(input); },
        contextSession: async (input) => (ctx as any).session.context(input),
        interruptSession: async (input) => { await (ctx as any).session.interrupt({ ...input, resume: false }); },
        removeSession: async (input) => { await (ctx as any).session.remove(input); },
      },
      getConfig,
      onRunsChanged: async (runs) => {
        try {
          await rpcEvents?.emit("runsChanged", { runs });
        } catch {
          // Ignore event delivery failures.
        }
      },
      onNotice: async (notice) => {
        await emitNotice(notice.title, notice.message, notice.variant);
      },
    });

    const rpc = await ctx.rpc.register(Subagents, {
      async configGet() {
        return {
          ok: true,
          config: currentConfig,
          path: store.path,
          exists: configExists,
          ...(configError ? { error: configError, errors: [configError] } : {}),
        };
      },

      async configReload() {
        try {
          const loaded = await store.load();
          setCurrentConfig(loaded.config, loaded.exists);
          await applyCurrentAgents();
          runner.kick();
          await emitConfigChanged();
          return { ok: true, config: currentConfig, path: store.path, exists: configExists };
        } catch (error) {
          const payload = configErrorPayload(error);
          configError = payload.error;
          return { ok: false, ...payload, config: currentConfig, path: store.path, exists: configExists };
        }
      },

      async catalogGet() {
        const location = { location: { directory: ctx.location.directory } };
        const anyCtx = ctx as any;
        const [skillsPart, mcpPart, pluginsPart, modelsPart] = await Promise.all([
          catalogPart(() => anyCtx.skill.list(location)),
          catalogPart(() => anyCtx.mcp.list(location)),
          catalogPart(() => anyCtx.plugin.list(location)),
          catalogPart(() => anyCtx.model.list(location)),
        ]);

        const skills = skillsPart.items
          .map((item: any) => ({
            id: String(item?.id ?? item?.name ?? ""),
            name: String(item?.name ?? item?.id ?? ""),
            description: String(item?.description ?? ""),
          }))
          .filter((item: any) => item.id);

        const mcp = mcpPart.items
          .map((item: any) => ({
            name: String(item?.name ?? ""),
            title: String(item?.title ?? item?.name ?? ""),
            status: String(item?.status?.status ?? item?.status ?? ""),
          }))
          .filter((item: any) => item.name);

        const plugins = pluginsPart.items
          .map((item: any) => ({
            id: String(item?.id ?? ""),
            builtin: item?.source?.type === "builtin",
            status: String(item?.state?.status ?? ""),
          }))
          .filter((item: any) => item.id);

        const models = modelsPart.items
          .map((item: any) => ({
            providerID: String(item?.providerID ?? ""),
            modelID: String(item?.id ?? item?.modelID ?? ""),
            name: String(item?.name ?? item?.id ?? item?.modelID ?? ""),
            variants: Array.isArray(item?.variants)
              ? item.variants.map((variant: any) => String(typeof variant === "string" ? variant : variant?.id ?? "")).filter(Boolean)
              : [],
            tools: item?.capabilities?.tools !== false,
          }))
          .filter((item: any) => item.providerID && item.modelID);

        const errors: string[] = [];
        if (skillsPart.error) errors.push(`skills: ${skillsPart.error}`);
        if (mcpPart.error) errors.push(`mcp: ${mcpPart.error}`);
        if (pluginsPart.error) errors.push(`plugins: ${pluginsPart.error}`);
        if (modelsPart.error) errors.push(`models: ${modelsPart.error}`);

        return {
          ok: errors.length === 0,
          ...(errors.length > 0 ? { error: errors.join("; "), errors } : {}),
          skills,
          mcp,
          plugins,
          models,
        };
      },

      async agentSave(input) {
        const blocked = blockedByConfigError();
        if (blocked) return blocked;
        try {
          const agent = parseAgent(asRecord(input).agent);
          const next = parseConfig(mergeAgent(currentConfig, agent));
          const saved = await store.save(next);
          setCurrentConfig(saved.config, saved.exists);
          await applyCurrentAgents();
          await emitConfigChanged();
          return { ok: true, config: currentConfig };
        } catch (error) {
          const payload = configErrorPayload(error);
          return { ok: false, ...payload };
        }
      },

      async agentDelete(input) {
        const blocked = blockedByConfigError();
        if (blocked) return blocked;
        try {
          const id = asString(asRecord(input).id)?.trim();
          if (!id) return { ok: false, error: "Agent id is required." };
          if (!currentConfig.agents.some((agent) => agent.id === id)) {
            return { ok: false, error: `Unknown subagent "${id}".` };
          }
          const next = parseConfig({
            ...currentConfig,
            agents: currentConfig.agents.filter((agent) => agent.id !== id),
          });
          const saved = await store.save(next);
          setCurrentConfig(saved.config, saved.exists);
          await applyCurrentAgents();
          await emitConfigChanged();
          return { ok: true, config: currentConfig };
        } catch (error) {
          const payload = configErrorPayload(error);
          return { ok: false, ...payload };
        }
      },

      async agentToggle(input) {
        const blocked = blockedByConfigError();
        if (blocked) return blocked;
        try {
          const rec = asRecord(input);
          const id = asString(rec.id)?.trim();
          const enabled = asBoolean(rec.enabled);
          if (!id) return { ok: false, error: "Agent id is required." };
          if (enabled === undefined) return { ok: false, error: "enabled must be a boolean." };
          const existing = currentConfig.agents.find((agent) => agent.id === id);
          if (!existing) return { ok: false, error: `Unknown subagent "${id}".` };
          const updated: SubagentConfig = { ...existing, enabled, updatedAt: new Date().toISOString() };
          const next = parseConfig({
            ...currentConfig,
            agents: currentConfig.agents.map((agent) => (agent.id === id ? updated : agent)),
          });
          const saved = await store.save(next);
          setCurrentConfig(saved.config, saved.exists);
          await applyCurrentAgents();
          await emitConfigChanged();
          return { ok: true, config: currentConfig };
        } catch (error) {
          const payload = configErrorPayload(error);
          return { ok: false, ...payload };
        }
      },

      async routingSet(input) {
        const blocked = blockedByConfigError();
        if (blocked) return blocked;
        try {
          const rec = asRecord(input);
          const candidateRouting = {
            ...currentConfig.routing,
            ...(rec.mode !== undefined ? { mode: rec.mode } : {}),
            ...(rec.maxParallel !== undefined ? { maxParallel: rec.maxParallel } : {}),
            ...(rec.keepSessions !== undefined ? { keepSessions: rec.keepSessions } : {}),
            ...(rec.sessionReuse !== undefined ? { sessionReuse: rec.sessionReuse } : {}),
            ...(rec.management !== undefined ? { management: rec.management } : {}),
            ...(Object.prototype.hasOwnProperty.call(rec, "routerModel") ? { routerModel: rec.routerModel } : {}),
          };
          const next = parseConfig({ ...currentConfig, routing: candidateRouting });
          const saved = await store.save(next);
          setCurrentConfig(saved.config, saved.exists);
          await applyCurrentAgents();
          runner.kick();
          await emitConfigChanged();
          return { ok: true, config: currentConfig };
        } catch (error) {
          const payload = configErrorPayload(error);
          return { ok: false, ...payload };
        }
      },

      async routeSuggest(input) {
        try {
          const task = asString(asRecord(input).task)?.trim();
          if (!task) return { ok: false, error: "task must be a non-empty string." };
          const suggestion = await suggestRouteWithOptionalLLM(ctx, currentConfig, task);
          return { ok: true, ...suggestion };
        } catch (error) {
          const payload = configErrorPayload(error);
          return { ok: false, ...payload };
        }
      },

      async runStart(input) {
        try {
          const rec = asRecord(input);
          const task = asString(rec.task)?.trim();
          const assignments: { agent: string; task: string }[] = [];
          if (Array.isArray(rec.assignments)) {
            for (const entry of rec.assignments) {
              const item = asRecord(entry);
              const agent = asString(item.agent)?.trim();
              const agentTask = asString(item.task)?.trim();
              if (agent && agentTask) assignments.push({ agent, task: agentTask });
            }
          }
          if (!task && assignments.length === 0) {
            return { ok: false, error: "Provide `task` or at least one `assignments` entry." };
          }

          const mode = rec.mode === "auto" ? "auto" : rec.mode === "manual" ? "manual" : undefined;
          const parentSessionID = asString(rec.parentSessionID)?.trim() || undefined;
          let requested = asStringArray(rec.agentIDs);
          for (const assignment of assignments) {
            if (!requested.includes(assignment.agent)) requested.push(assignment.agent);
          }

          if (requested.length === 0 && mode === "auto") {
            const suggestion = suggestRoute(currentConfig, task ?? "");
            if (suggestion.suggested) requested = [suggestion.suggested];
          }

          if (requested.length === 0) {
            return { ok: false, error: "No subagents were selected for this task." };
          }

          const rawEntries: { agent: string; task?: string }[] = [
            ...asStringArray(rec.agentIDs).map((agent) => ({ agent })),
            ...assignments.map((assignment) => ({ agent: assignment.agent, task: assignment.task })),
          ];
          if (rawEntries.length === 0 && mode === "auto") {
            const suggestion = suggestRoute(currentConfig, task ?? "");
            if (suggestion.suggested) rawEntries.push({ agent: suggestion.suggested });
          }
          if (rawEntries.length > 16) {
            return { ok: false, error: "At most 16 subagent runs can be started in one call." };
          }

          const entries: { agentID: string; task?: string }[] = [];
          const errors: string[] = [];
          for (const raw of rawEntries) {
            const agent = resolveAgent(currentConfig, raw.agent);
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
            return { ok: false, error: errors.join(" "), errors };
          }
          if (entries.length === 0) {
            return { ok: false, error: "No subagents were selected for this task." };
          }

          const runs = runner.start({
            task: task ?? assignments[0]!.task,
            agentIDs: [...new Set(entries.map((entry) => entry.agentID))],
            entries,
            ...(parentSessionID ? { parentSessionID } : {}),
          });
          if (runs.length === 0) {
            return { ok: false, error: "No subagent runs were started." };
          }
          return { ok: true, runs };
        } catch (error) {
          const payload = configErrorPayload(error);
          return { ok: false, ...payload };
        }
      },

      async runList(input) {
        try {
          const parentSessionID = asString(asRecord(input).parentSessionID)?.trim() || undefined;
          return { ok: true, runs: runner.list(parentSessionID) };
        } catch (error) {
          const payload = configErrorPayload(error);
          return { ok: false, ...payload };
        }
      },

      async runCancel(input) {
        try {
          const runID = asString(asRecord(input).runID)?.trim();
          if (!runID) return { ok: false, error: "runID is required." };
          const run = await runner.cancel(runID);
          if (!run) return { ok: false, error: `Unknown run "${runID}".` };
          return { ok: true, run, runs: runner.list() };
        } catch (error) {
          const payload = configErrorPayload(error);
          return { ok: false, ...payload };
        }
      },

      async runClear() {
        try {
          const cleared = runner.clear();
          return { ok: true, cleared, runs: runner.list() };
        } catch (error) {
          const payload = configErrorPayload(error);
          return { ok: false, ...payload };
        }
      },
    });

    rpcEvents = rpc.events;

    if (configError) {
      await emitNotice("Subagent config error", configError, "error");
    }

    const toolRegistration = (await registerSubagentsTool(
      ctx as unknown as Parameters<typeof registerSubagentsTool>[0],
      runner,
      getConfig,
    )) as { dispose(): Promise<void> };

    let policyRegistration: { dispose(): Promise<void> | void } | undefined;
    try {
      policyRegistration = await registerManagementPolicy(ctx as unknown as Parameters<typeof registerManagementPolicy>[0], getConfig);
    } catch (error) {
      await emitNotice("Subagent policy unavailable", errorMessage(error), "warning");
    }

    // Force every request from a configured subagent session to use that
    // agent's saved model, even when the session was reused or created with
    // a different (e.g. default) model.
    let modelRegistration: { dispose(): Promise<void> | void } | undefined;
    try {
      const anyCtx = ctx as any;
      if (typeof anyCtx.session?.hook === "function") {
        modelRegistration = (await anyCtx.session.hook("experimental.model.resolve", (input: any) => {
          const agentID = typeof input?.agent === "string" ? input.agent : "";
          if (!agentID.startsWith("subagent_")) return;
          const configID = agentID.slice("subagent_".length);
          const agent = currentConfig.agents.find((entry) => entry.id === configID);
          if (!agent || !agent.enabled || !agent.model) return;
          input.model = {
            providerID: agent.model.providerID,
            id: agent.model.modelID,
            ...(agent.model.variant ? { variant: agent.model.variant } : {}),
          };
        })) as { dispose(): Promise<void> | void };
      }
    } catch (error) {
      await emitNotice("Subagent model enforcement unavailable", errorMessage(error), "warning");
    }

    const stopWatching = store.watch(
      (loaded) => {
        void (async () => {
          try {
            setCurrentConfig(loaded.config, loaded.exists);
            await applyCurrentAgents();
            runner.kick();
            await emitConfigChanged();
            await emitNotice(
              "Subagent config reloaded",
              "The subagent configuration was reloaded from disk.",
              "info",
            );
          } catch (error) {
            await emitNotice("Subagent config reload failed", errorMessage(error), "error");
          }
        })();
      },
      (error) => {
        const message = errorMessage(error);
        configError = message;
        void emitNotice("Subagent config reload failed", message, "error");
      },
    );

    return () => {
      stopWatching();
      runner.dispose();
      void policyRegistration?.dispose();
      void modelRegistration?.dispose();
      void toolRegistration.dispose().catch(() => undefined);
      void agentRegistration.dispose().catch(() => undefined);
      void rpc.dispose().catch(() => undefined);
    };
  },
});
