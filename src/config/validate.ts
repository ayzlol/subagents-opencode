import {
  CONFIG_VERSION,
  isManagementMode,
  isModelRef,
  isRole,
  isRoutingMode,
  ROLES,
  slugify,
  type ModelRef,
  type RoutingConfig,
  type SessionReuseMode,
  type SubagentConfig,
  type SubagentsConfig,
} from "./types.js";
import { createEmptyConfig } from "./defaults.js";

function isSessionReuseMode(value: unknown): value is SessionReuseMode {
  return value === "off" || value === "per-agent";
}

export class ConfigError extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super(errors[0] ?? "Invalid subagent configuration");
    this.name = "ConfigError";
    this.errors = errors;
  }
}

export interface ParsedConfig {
  config: SubagentsConfig;
}

const ID_PATTERN = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function normalizeModel(value: unknown, where: string, errors: string[]): ModelRef | null {
  if (value === null || value === undefined) return null;
  if (!isObject(value)) {
    errors.push(`${where}: model must be an object or null.`);
    return null;
  }
  if (typeof value.providerID !== "string" || value.providerID.length === 0) {
    errors.push(`${where}: model.providerID must be a non-empty string.`);
  }
  if (typeof value.modelID !== "string" || value.modelID.length === 0) {
    errors.push(`${where}: model.modelID must be a non-empty string.`);
  }
  if (value.variant !== undefined && value.variant !== null && typeof value.variant !== "string") {
    errors.push(`${where}: model.variant must be a string or null.`);
  }
  if (errors.length > 0) return null;
  const model: ModelRef = {
    providerID: value.providerID as string,
    modelID: value.modelID as string,
  };
  if (typeof value.variant === "string" && value.variant.length > 0) {
    model.variant = value.variant;
  }
  return model;
}

function normalizeStringList(value: unknown, where: string, errors: string[]): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    errors.push(`${where}: must be an array of strings.`);
    return [];
  }
  const out: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    const trimmed = entry.trim();
    if (trimmed && !out.includes(trimmed)) out.push(trimmed);
  }
  return out;
}

function normalizeAgent(
  value: unknown,
  index: number,
  errors: string[],
): SubagentConfig | null {
  const where = `agents[${index}]`;
  if (!isObject(value)) {
    errors.push(`${where}: must be an object.`);
    return null;
  }

  const name = asString(value.name).trim();
  if (name.length === 0) errors.push(`${where}: name must be a non-empty string.`);

  const rawID = asString(value.id).trim();
  const id = rawID.length > 0 ? rawID : slugify(name || `agent-${index + 1}`);
  if (!ID_PATTERN.test(id)) {
    errors.push(
      `${where}: id "${id}" must be lowercase letters, digits, dashes, or underscores.`,
    );
  }

  if (!isRole(value.role)) {
    errors.push(`${where}: role must be one of ${ROLES.join(", ")}.`);
  }

  if (value.enabled !== undefined && typeof value.enabled !== "boolean") {
    errors.push(`${where}: enabled must be a boolean.`);
  }

  const keywords = Array.isArray(value.keywords)
    ? value.keywords.filter((keyword): keyword is string => typeof keyword === "string")
    : [];
  if (value.keywords !== undefined && !Array.isArray(value.keywords)) {
    errors.push(`${where}: keywords must be an array of strings.`);
  }

  const now = new Date().toISOString();
  const model = normalizeModel(value.model, where, errors);
  const role = isRole(value.role) ? value.role : "custom";

  if (errors.length > 0) return null;

  const capsRaw = isObject(value.capabilities) ? value.capabilities : undefined;
  if (value.capabilities !== undefined && value.capabilities !== null && !capsRaw) {
    errors.push(`${where}: capabilities must be an object.`);
  }
  const capabilities = {
    deniedSkills: normalizeStringList(capsRaw?.deniedSkills, `${where}.capabilities.deniedSkills`, errors),
    deniedMcp: normalizeStringList(capsRaw?.deniedMcp, `${where}.capabilities.deniedMcp`, errors),
    deniedPlugins: normalizeStringList(capsRaw?.deniedPlugins, `${where}.capabilities.deniedPlugins`, errors),
  };

  return {
    id,
    name,
    role,
    description: asString(value.description).trim(),
    enabled: value.enabled !== false,
    model,
    instructions: asString(value.instructions),
    keywords: keywords.map((keyword) => keyword.trim()).filter(Boolean),
    capabilities,
    createdAt: asString(value.createdAt).trim() || now,
    updatedAt: asString(value.updatedAt).trim() || now,
  };
}

function normalizeRouting(value: unknown, errors: string[]): RoutingConfig {
  const defaults = createEmptyConfig().routing;
  if (value === undefined) return defaults;
  if (!isObject(value)) {
    errors.push("routing: must be an object.");
    return defaults;
  }

  const mode = value.mode ?? defaults.mode;
  if (!isRoutingMode(mode)) {
    errors.push('routing.mode: must be "off", "suggest", or "auto".');
  }

  const maxParallel = value.maxParallel ?? defaults.maxParallel;
  if (
    typeof maxParallel !== "number" ||
    !Number.isInteger(maxParallel) ||
    maxParallel < 1 ||
    maxParallel > 16
  ) {
    errors.push("routing.maxParallel: must be an integer between 1 and 16.");
  }

  if (value.keepSessions !== undefined && typeof value.keepSessions !== "boolean") {
    errors.push("routing.keepSessions: must be a boolean.");
  }

  if (value.sessionReuse !== undefined && !isSessionReuseMode(value.sessionReuse)) {
    errors.push('routing.sessionReuse: must be "off" or "per-agent".');
  }

  const management = value.management ?? defaults.management;
  if (!isManagementMode(management)) {
    errors.push('routing.management: must be "off", "manager", "cowork", or "split".');
  }

  const runTimeoutMs = value.runTimeoutMs ?? defaults.runTimeoutMs;
  if (
    typeof runTimeoutMs !== "number" ||
    !Number.isInteger(runTimeoutMs) ||
    runTimeoutMs < 0 ||
    (runTimeoutMs > 0 && runTimeoutMs < 30000) ||
    runTimeoutMs > 7200000
  ) {
    errors.push("routing.runTimeoutMs: must be 0 (off) or an integer between 30000 and 7200000.");
  }

  if (value.retryTransient !== undefined && typeof value.retryTransient !== "boolean") {
    errors.push("routing.retryTransient: must be a boolean.");
  }

  const keepSessions = typeof value.keepSessions === "boolean" ? value.keepSessions : defaults.keepSessions;
  // Backward compat: if sessionReuse missing, derive from keepSessions to preserve old cleanup behavior.
  const sessionReuse = isSessionReuseMode(value.sessionReuse)
    ? value.sessionReuse
    : keepSessions === false
      ? "off"
      : defaults.sessionReuse;

  return {
    mode: isRoutingMode(mode) ? mode : defaults.mode,
    routerModel: normalizeModel(value.routerModel, "routing.routerModel", errors),
    maxParallel:
      typeof maxParallel === "number" && Number.isInteger(maxParallel)
        ? Math.min(16, Math.max(1, maxParallel))
        : defaults.maxParallel,
    keepSessions,
    sessionReuse,
    management: isManagementMode(management) ? management : defaults.management,
    runTimeoutMs:
      typeof runTimeoutMs === "number" && Number.isInteger(runTimeoutMs) && runTimeoutMs >= 0
        ? Math.min(7200000, runTimeoutMs)
        : defaults.runTimeoutMs,
    retryTransient: typeof value.retryTransient === "boolean" ? value.retryTransient : defaults.retryTransient,
  };
}

/** Validates and normalizes a full configuration file. */
export function parseConfig(value: unknown): SubagentsConfig {
  if (!isObject(value)) {
    throw new ConfigError([
      "Config: the file must contain a JSON object with a version and an agents array.",
    ]);
  }

  const errors: string[] = [];

  if (value.version !== undefined && value.version !== CONFIG_VERSION) {
    errors.push(
      `Config: unsupported version ${String(value.version)}. Expected version ${CONFIG_VERSION}.`,
    );
  }

  if (!Array.isArray(value.agents)) {
    errors.push("Config: agents must be an array.");
  }

  const agents: SubagentConfig[] = [];
  if (Array.isArray(value.agents)) {
    value.agents.forEach((entry, index) => {
      const before = errors.length;
      const agent = normalizeAgent(entry, index, errors);
      if (agent && errors.length === before) agents.push(agent);
    });
  }

  const seen = new Set<string>();
  for (const agent of agents) {
    if (seen.has(agent.id)) {
      errors.push(`agents: duplicate id "${agent.id}". Every subagent id must be unique.`);
    }
    seen.add(agent.id);
  }

  const routing = normalizeRouting(value.routing, errors);

  if (errors.length > 0) throw new ConfigError(errors);

  return {
    version: CONFIG_VERSION,
    routing,
    agents,
  };
}

/** Validates one subagent submitted from the UI. */
export function parseAgent(value: unknown): SubagentConfig {
  const errors: string[] = [];
  const agent = normalizeAgent(value, 0, errors);
  if (!agent || errors.length > 0) throw new ConfigError(errors);
  return agent;
}

export function mergeAgent(
  config: SubagentsConfig,
  agent: SubagentConfig,
): SubagentsConfig {
  const index = config.agents.findIndex((entry) => entry.id === agent.id);
  const next = [...config.agents];
  if (index >= 0) {
    const previous = next[index]!;
    next[index] = {
      ...agent,
      createdAt: previous.createdAt,
      updatedAt: new Date().toISOString(),
    };
  } else {
    next.push({ ...agent, updatedAt: new Date().toISOString() });
  }
  return { ...config, agents: next };
}

export function isModelRefInput(value: unknown): value is ModelRef {
  return isModelRef(value);
}
