/**
 * Schema for `.opencode/subagents.json` and the runtime records shared by the
 * server and TUI parts of the plugin.
 *
 * Every persisted value is plain JSON so the file stays editable by hand.
 */

export const CONFIG_VERSION = 1;

export const ROLES = [
  "research",
  "debug",
  "code-review",
  "testing",
  "custom",
] as const;

export type Role = (typeof ROLES)[number];

export type RoutingMode = "off" | "suggest" | "auto";

export type SessionReuseMode = "off" | "per-agent";

/**
 * How the primary assistant works with the configured subagents.
 * - `off`: no team policy is added to the session.
 * - `manager`: the assistant plans, delegates and verifies the team's work.
 * - `cowork`: the assistant works on its own part while the team handles the rest.
 * - `split`: every subagent gets its own independent subtask.
 */
export type ManagementMode = "off" | "manager" | "cowork" | "split";

export type RunState =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export interface ModelRef {
  providerID: string;
  modelID: string;
  variant?: string | null;
}

/**
 * Per-subagent capability restrictions. An empty list means every installed
 * item is allowed; a listed name is denied for this subagent only.
 */
export interface AgentCapabilities {
  deniedSkills: string[];
  deniedMcp: string[];
  deniedPlugins: string[];
}

export interface SubagentConfig {
  /** Stable slug. Used for the generated agent id `subagent_<id>`. */
  id: string;
  name: string;
  role: Role;
  description: string;
  enabled: boolean;
  /** `null` inherits the session's default model. */
  model: ModelRef | null;
  /** Appended to the generated agent's system prompt. */
  instructions: string;
  keywords: string[];
  /** Installed skills, MCP servers, and plugins denied for this subagent. */
  capabilities: AgentCapabilities;
  createdAt: string;
  updatedAt: string;
}

export interface RoutingConfig {
  /** `off` disables matching, `suggest` asks first, `auto` dispatches. */
  mode: RoutingMode;
  /** Optional model used only to break close routing ties. */
  routerModel: ModelRef | null;
  /** Maximum number of subagent sessions running at the same time. */
  maxParallel: number;
  /** Keep finished child sessions for inspection instead of removing them. */
  keepSessions: boolean;
  /** Reuse child sessions to avoid session pile-up. */
  sessionReuse: SessionReuseMode;
  /** How the primary assistant works with the subagents. */
  management: ManagementMode;
  /** Per-run deadline in milliseconds. `0` disables the timeout. */
  runTimeoutMs: number;
  /** Retry a failed run once when the failure is transient (quota/unavailable). */
  retryTransient: boolean;
}

export interface SubagentsConfig {
  version: typeof CONFIG_VERSION;
  routing: RoutingConfig;
  agents: SubagentConfig[];
}

export interface RouteCandidate {
  id: string;
  name: string;
  score: number;
  reasons: string[];
}

export interface RouteSuggestion {
  suggested: string | null;
  candidates: RouteCandidate[];
  /** `llm` when the optional router model was consulted. */
  source: "heuristic" | "llm";
}

export type FailureKind = "rate_limit" | "model_unavailable" | "model_not_found" | "timeout" | "other";

export interface RunRecord {
  runID: string;
  groupID?: string;
  agentID: string;
  agentName: string;
  /** Configured model captured for this run (the model that must be used). */
  model: ModelRef | null;
  /** Model the host session actually resolved, when known. */
  actualModel?: ModelRef | null;
  /** Live stage while queued/running, e.g. "starting session". */
  phase?: string;
  /** Latest observed activity, e.g. `bash: npm test` or a short assistant text snippet. */
  activity?: string;
  /** 1 for the first try, 2 when auto-retried after a transient failure. */
  attempt?: number;
  /** Original run id when this run is an automatic retry of an earlier one. */
  retryOf?: string;
  task: string;
  state: RunState;
  sessionID?: string;
  /** Concise result summary, at most `SUMMARY_LIMIT` characters. */
  summary?: string;
  error?: string;
  failureKind?: FailureKind;
  /** Set when the run was started from a parent session. */
  parentSessionID?: string;
  queuedAt: number;
  startedAt?: number;
  endedAt?: number;
}

export const SUMMARY_LIMIT = 280;

/** Maximum subagent runs started in one batch and executed at once. */
export const MAX_PARALLEL = 16;

/** Convert a stored model reference to the host SDK's model shape. */
export function toSdkModel(model: ModelRef | null): { providerID: string; id: string; variant?: string } | undefined {
  if (!model) return undefined;
  return {
    providerID: model.providerID,
    id: model.modelID,
    ...(model.variant ? { variant: model.variant } : {}),
  };
}

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function isRoutingMode(value: unknown): value is RoutingMode {
  return value === "off" || value === "suggest" || value === "auto";
}

export function isManagementMode(value: unknown): value is ManagementMode {
  return value === "off" || value === "manager" || value === "cowork" || value === "split";
}

export function isRunState(value: unknown): value is RunState {
  return (
    value === "queued" ||
    value === "running" ||
    value === "completed" ||
    value === "failed" ||
    value === "cancelled"
  );
}

export function isModelRef(value: unknown): value is ModelRef {
  if (typeof value !== "object" || value === null) return false;
  const ref = value as Record<string, unknown>;
  return typeof ref.providerID === "string" && typeof ref.modelID === "string";
}

export function agentIDFor(configID: string): string {
  return `subagent_${configID}`;
}

export function modelLabel(model: ModelRef | null | undefined): string {
  if (!model) return "session default";
  const base = `${model.providerID}/${model.modelID}`;
  return model.variant ? `${base}#${model.variant}` : base;
}

export function slugify(value: string): string {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug.length > 0 ? slug : "agent";
}
