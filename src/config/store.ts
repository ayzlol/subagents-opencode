import { existsSync, promises as fs, watchFile, unwatchFile } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { CONFIG_VERSION } from "./types.js";
import { DEFAULT_CONFIG_PATH, createEmptyConfig } from "./defaults.js";
import { ConfigError, parseConfig } from "./validate.js";
import type { SubagentConfig, SubagentsConfig } from "./types.js";

export type ConfigScope = "global" | "project";

export interface ConfigFileInfo {
  path: string;
  exists: boolean;
  agents: number;
}

export interface ConfigSources {
  project: ConfigFileInfo;
  global: ConfigFileInfo | null;
}

export interface LoadedConfig {
  config: SubagentsConfig;
  exists: boolean;
  path: string;
  /** Where each agent is defined: the shared global file or this project. */
  scopes: Record<string, ConfigScope>;
  /** Agent ids defined in both configs; the project definition wins. */
  overrides: string[];
  sources: ConfigSources;
  /** Non-fatal problems, e.g. an unreadable shared config that was ignored. */
  warnings: string[];
}

export interface ConfigStoreOptions {
  /**
   * Shared config merged under the project config. `null` disables the merge.
   * Production passes `defaultGlobalConfigPath()`; tests stay isolated.
   */
  globalPath?: string | null;
}

/** The shared config every project inherits, under the OpenCode config root. */
export function defaultGlobalConfigPath(): string {
  const xdgRoot = process.env.XDG_CONFIG_HOME?.trim() || join(homedir(), ".config");
  const xdg = join(xdgRoot, "opencode", "subagents.json");
  const legacy = join(homedir(), ".opencode", "subagents.json");
  // Prefer an existing file; default to the XDG location for new setups.
  if (existsSync(xdg)) return xdg;
  if (existsSync(legacy)) return legacy;
  return xdg;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return String(error ?? "unknown error");
}

function withoutTimestamps(agent: SubagentConfig): Record<string, unknown> {
  const { createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = agent;
  return rest;
}

function sameAgent(left: SubagentConfig, right: SubagentConfig): boolean {
  return JSON.stringify(withoutTimestamps(left)) === JSON.stringify(withoutTimestamps(right));
}

function sameRouting(left: SubagentsConfig["routing"], right: SubagentsConfig["routing"]): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

interface ReadResult {
  config: SubagentsConfig;
  exists: boolean;
  /** True when the file explicitly sets `routing`, so it may override the shared config. */
  hasRouting: boolean;
}

/**
 * Owns `.opencode/subagents.json`, optionally merged with a shared config.
 *
 * The project file wins on conflicts; agents that exist only in the shared
 * file are inherited. Writes only touch the project file, and a shared agent
 * is copied into it only when it was actually changed. `removeAgent` removes
 * an agent from the file that defines it, so a shared agent can be deleted
 * globally with an explicit action.
 */
export class ConfigStore {
  readonly path: string;
  private readonly globalPath: string | null;
  private writeQueue: Promise<void> = Promise.resolve();
  private lastSaved: string | null = null;
  private stopWatching: (() => void) | null = null;
  private globalConfig: SubagentsConfig | null = null;
  private projectHasRouting = false;
  private scopes = new Map<string, ConfigScope>();
  private warnings: string[] = [];
  private sources: ConfigSources = {
    project: { path: "", exists: false, agents: 0 },
    global: null,
  };

  constructor(
    private readonly directory: string,
    configPath: string = DEFAULT_CONFIG_PATH,
    options: ConfigStoreOptions = {},
  ) {
    this.path = isAbsolute(configPath) ? configPath : resolve(directory, configPath);
    const globalPath = options.globalPath ?? null;
    this.globalPath =
      globalPath && resolve(globalPath) !== resolve(this.path) ? resolve(globalPath) : null;
    this.sources.project = { path: this.path, exists: false, agents: 0 };
    this.sources.global = this.globalPath
      ? { path: this.globalPath, exists: false, agents: 0 }
      : null;
  }

  private async readFile(file: string): Promise<ReadResult> {
    let raw: string;
    try {
      raw = await fs.readFile(file, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return { config: createEmptyConfig(), exists: false, hasRouting: false };
      }
      throw new ConfigError([`Config: cannot read ${file}: ${(error as Error).message}`]);
    }

    if (raw.trim().length === 0) {
      return { config: createEmptyConfig(), exists: true, hasRouting: false };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new ConfigError([`Config: ${file} is not valid JSON: ${(error as Error).message}`]);
    }

    return {
      config: parseConfig(parsed),
      exists: true,
      hasRouting: typeof parsed === "object" && parsed !== null && "routing" in parsed,
    };
  }

  async load(): Promise<LoadedConfig> {
    const project = await this.readFile(this.path);

    let global: ReadResult | null = null;
    const warnings: string[] = [];
    if (this.globalPath) {
      try {
        global = await this.readFile(this.globalPath);
      } catch (error) {
        warnings.push(`Shared config ignored: ${errorMessage(error)}`);
      }
    }

    const globalConfig = global?.exists ? global.config : null;
    const agents: SubagentConfig[] = [];
    const scopes = new Map<string, ConfigScope>();
    const overrides: string[] = [];
    const projectAgents = new Map(project.config.agents.map((agent) => [agent.id, agent]));

    if (globalConfig) {
      for (const agent of globalConfig.agents) {
        const override = projectAgents.get(agent.id);
        if (override) overrides.push(agent.id);
        agents.push(override ?? agent);
        scopes.set(agent.id, override ? "project" : "global");
      }
    }
    for (const agent of project.config.agents) {
      if (scopes.has(agent.id)) continue;
      agents.push(agent);
      scopes.set(agent.id, "project");
    }

    // Routing follows the shared config until this project explicitly sets its own.
    const routing = !project.hasRouting && globalConfig ? globalConfig.routing : project.config.routing;
    const config: SubagentsConfig = {
      version: CONFIG_VERSION,
      routing,
      agents,
    };

    this.globalConfig = globalConfig;
    this.projectHasRouting = project.hasRouting;
    this.scopes = scopes;
    this.warnings = warnings;
    this.sources = {
      project: { path: this.path, exists: project.exists, agents: project.config.agents.length },
      global: this.globalPath
        ? {
            path: this.globalPath,
            exists: Boolean(global?.exists),
            agents: globalConfig?.agents.length ?? 0,
          }
        : null,
    };

    return {
      config,
      exists: project.exists || Boolean(global?.exists),
      path: this.path,
      scopes: this.scopesRecord(),
      overrides,
      sources: this.sources,
      warnings,
    };
  }

  private scopesRecord(): Record<string, ConfigScope> {
    return Object.fromEntries(this.scopes);
  }

  /**
   * Agents that must physically live in the project file: new agents, project
   * overrides, and shared agents whose current value differs from the shared
   * definition. Unchanged shared agents stay inherited instead of duplicated.
   */
  private projectAgents(config: SubagentsConfig): SubagentConfig[] {
    if (!this.globalConfig) return config.agents;
    const shared = new Map(this.globalConfig.agents.map((agent) => [agent.id, agent]));
    return config.agents.filter((agent) => {
      const original = shared.get(agent.id);
      if (!original) return true;
      if (this.scopes.get(agent.id) === "project") return true;
      return !sameAgent(original, agent);
    });
  }

  private async write(
    file: string,
    config: { version: typeof CONFIG_VERSION; routing?: SubagentsConfig["routing"]; agents: SubagentConfig[] },
  ): Promise<void> {
    const payload = `${JSON.stringify(config, null, 2)}\n`;
    await this.enqueue(async () => {
      await fs.mkdir(dirname(file), { recursive: true });
      const temporary = join(
        dirname(file),
        `.${Date.now()}-${process.pid}.subagents.tmp`,
      );
      await fs.writeFile(temporary, payload, "utf8");
      await fs.rename(temporary, file);
    });
  }

  /** Validates, serializes, and atomically replaces the project config. */
  async save(config: SubagentsConfig): Promise<LoadedConfig> {
    // Keep inheriting shared routing until the project actually changes it.
    const includeRouting =
      this.projectHasRouting ||
      !this.globalConfig ||
      !sameRouting(config.routing, this.globalConfig.routing);
    const projectConfig: {
      version: typeof CONFIG_VERSION;
      routing?: SubagentsConfig["routing"];
      agents: SubagentConfig[];
    } = {
      version: CONFIG_VERSION,
      ...(includeRouting ? { routing: config.routing } : {}),
      agents: this.projectAgents(config),
    };
    await this.write(this.path, projectConfig);
    const loaded = await this.load();
    this.lastSaved = JSON.stringify(loaded.config);
    return loaded;
  }

  /**
   * Removes an agent from the file that defines it. Deleting an inherited
   * shared agent is an explicit global removal; deleting a project agent only
   * affects this project.
   */
  async removeAgent(id: string): Promise<LoadedConfig> {
    const scope = this.scopes.get(id) ?? "project";
    const file = scope === "global" && this.globalPath ? this.globalPath : this.path;
    const current = await this.readFile(file);
    if (current.exists) {
      const next: { version: typeof CONFIG_VERSION; routing?: SubagentsConfig["routing"]; agents: SubagentConfig[] } = {
        version: CONFIG_VERSION,
        ...(current.hasRouting ? { routing: current.config.routing } : {}),
        agents: current.config.agents.filter((agent) => agent.id !== id),
      };
      await this.write(file, next);
    }
    const loaded = await this.load();
    this.lastSaved = JSON.stringify(loaded.config);
    return loaded;
  }

  private enqueue(task: () => Promise<void>): Promise<void> {
    const next = this.writeQueue.then(task, task);
    this.writeQueue = next.catch(() => undefined);
    return next;
  }

  /** Polls the project and shared config files; `onChange` runs after an external edit. */
  watch(
    onChange: (loaded: LoadedConfig) => void,
    onError?: (error: unknown) => void,
  ): () => void {
    if (this.stopWatching) return this.stopWatching;

    let timer: NodeJS.Timeout | undefined;
    const files = [this.path, this.globalPath].filter((file): file is string => Boolean(file));
    const onFileChange = (current: { mtimeMs: number }) => {
      if (!current.mtimeMs) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void this.load()
          .then((loaded) => {
            if (!loaded.exists) return;
            const serialized = JSON.stringify(loaded.config);
            // Ignore the echo from our own atomic write.
            if (serialized === this.lastSaved) return;
            this.lastSaved = serialized;
            onChange(loaded);
          })
          .catch((error) => onError?.(error));
      }, 200);
    };
    for (const file of files) {
      const watcher = watchFile(file, { interval: 1000 }, onFileChange);
      watcher.unref();
    }

    this.stopWatching = () => {
      if (timer) clearTimeout(timer);
      for (const file of files) unwatchFile(file);
      this.stopWatching = null;
    };
    return this.stopWatching;
  }

  close(): void {
    this.stopWatching?.();
  }

  get configSources(): ConfigSources {
    return this.sources;
  }

  get configScopes(): Record<string, ConfigScope> {
    return this.scopesRecord();
  }

  get configOverrides(): string[] {
    if (!this.globalConfig) return [];
    const shared = new Set(this.globalConfig.agents.map((agent) => agent.id));
    return [...this.scopes.entries()]
      .filter(([id, scope]) => scope === "project" && shared.has(id))
      .map(([id]) => id);
  }

  get configWarnings(): string[] {
    return [...this.warnings];
  }
}
