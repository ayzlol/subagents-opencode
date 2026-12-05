import {
  CONFIG_VERSION,
  type Role,
  type SubagentConfig,
  type SubagentsConfig,
} from "./types.js";

export interface RolePreset {
  description: string;
  instructions: string;
  keywords: string[];
}

export const ROLE_PRESETS: Record<Role, RolePreset> = {
  research: {
    description: "Finds, compares, and summarizes information",
    instructions:
      "You are a research subagent. Gather evidence before answering, prefer primary sources, and finish with a short summary that lists the sources you used.",
    keywords: ["research", "investigate", "find", "compare", "docs", "sources"],
  },
  debug: {
    description: "Diagnoses failures and proposes minimal fixes",
    instructions:
      "You are a debugging subagent. Reproduce the problem, isolate the root cause, and report the smallest viable fix with the evidence that supports it. Do not refactor unrelated code.",
    keywords: ["debug", "bug", "error", "failure", "crash", "stack", "regression"],
  },
  "code-review": {
    description: "Reviews changes for correctness and risk",
    instructions:
      "You are a code review subagent. Focus on correctness, edge cases, security, and missing tests. Report findings ordered by severity with file and line references.",
    keywords: ["review", "audit", "correctness", "security", "diff", "pull request"],
  },
  testing: {
    description: "Writes and runs focused tests",
    instructions:
      "You are a testing subagent. Cover behavior and edge cases, keep tests deterministic, and report exact commands with their results. Never weaken an existing assertion to make a test pass.",
    keywords: ["test", "spec", "coverage", "fixture", "assert", "verify"],
  },
  custom: {
    description: "Custom subagent",
    instructions: "",
    keywords: [],
  },
};

export const DEFAULT_CONFIG_PATH = ".opencode/subagents.json";

export function createEmptyConfig(): SubagentsConfig {
  return {
    version: CONFIG_VERSION,
    routing: {
      mode: "suggest",
      routerModel: null,
      maxParallel: 2,
      keepSessions: true,
      sessionReuse: "per-agent",
      management: "manager",
      runTimeoutMs: 1800000,
      retryTransient: false,
    },
    agents: [],
  };
}

export function createAgent(input: {
  id: string;
  name: string;
  role: Role;
  description?: string;
  enabled?: boolean;
  model?: SubagentConfig["model"];
  instructions?: string;
  keywords?: string[];
  capabilities?: SubagentConfig["capabilities"];
}): SubagentConfig {
  const preset = ROLE_PRESETS[input.role];
  const now = new Date().toISOString();
  return {
    id: input.id,
    name: input.name,
    role: input.role,
    description: input.description ?? preset.description,
    enabled: input.enabled ?? true,
    model: input.model ?? null,
    instructions: input.instructions ?? preset.instructions,
    keywords: input.keywords ?? [...preset.keywords],
    capabilities: input.capabilities ?? { deniedSkills: [], deniedMcp: [], deniedPlugins: [] },
    createdAt: now,
    updatedAt: now,
  };
}
