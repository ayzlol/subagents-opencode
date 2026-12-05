import path from "node:path";
import { pathToFileURL } from "node:url";

const buildDir = process.env.SUBAGENTS_BUILD_DIR;

export async function importBuild(relativePath) {
  if (!buildDir) throw new Error("SUBAGENTS_BUILD_DIR is not set; run tests via npm test");
  return import(pathToFileURL(path.join(buildDir, relativePath)).href);
}

export function makeAgent(id, overrides = {}) {
  return {
    id,
    name: overrides.name ?? id,
    role: overrides.role ?? "custom",
    description: overrides.description ?? "",
    enabled: overrides.enabled ?? true,
    model: "model" in overrides ? overrides.model : { providerID: "opencode", modelID: `model-${id}` },
    instructions: overrides.instructions ?? "",
    keywords: overrides.keywords ?? [],
    capabilities: overrides.capabilities ?? { deniedSkills: [], deniedMcp: [], deniedPlugins: [] },
    createdAt: overrides.createdAt ?? "2026-01-01T00:00:00.000Z",
    updatedAt: overrides.updatedAt ?? "2026-01-01T00:00:00.000Z",
  };
}

export function makeConfig(agents, routingOverrides = {}) {
  return {
    version: 1,
    routing: {
      mode: "suggest",
      routerModel: null,
      maxParallel: 16,
      keepSessions: true,
      sessionReuse: "per-agent",
      management: "manager",
      ...routingOverrides,
    },
    agents,
  };
}

export const tick = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Fake runner host. promptSession stays pending until releaseAll() (or
 * interruptSession rejects it), so tests can observe queued/running states.
 */
export function makeHost(options = {}) {
  let sequence = 0;
  const pending = new Map();
  const created = [];
  const removed = [];
  let failPromptTimes = options.failPromptTimes ?? 0;
  const failureMessage = options.failureMessage ?? "429 rate limit quota exceeded";
  const contextValue = options.contextValue ?? {};

  const host = {
    createSession: async (input) => {
      const id = `ses_${++sequence}`;
      created.push({ id, input });
      return { id, model: input.model };
    },
    getSession: async () => ({}),
    promptSession: (input) => {
      if (failPromptTimes > 0) {
        failPromptTimes -= 1;
        return Promise.reject(new Error(failureMessage));
      }
      return new Promise((resolve, reject) => {
        pending.set(input.sessionID, { resolve, reject });
      });
    },
    waitSession: async () => {},
    contextSession: async () => contextValue,
    interruptSession: async ({ sessionID }) => {
      const entry = pending.get(sessionID);
      if (entry) {
        pending.delete(sessionID);
        entry.reject(new Error("interrupted"));
      }
    },
    removeSession: async ({ sessionID }) => {
      removed.push(sessionID);
    },
  };

  return {
    host,
    created,
    removed,
    pendingCount: () => pending.size,
    releaseAll() {
      for (const entry of pending.values()) entry.resolve();
      pending.clear();
    },
  };
}
