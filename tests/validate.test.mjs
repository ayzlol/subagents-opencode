import assert from "node:assert/strict";
import { test } from "node:test";
import { importBuild } from "./helpers.mjs";

const { parseConfig, parseAgent, ConfigError } = await importBuild("config/validate.js");

function baseConfig(overrides = {}) {
  return {
    version: 1,
    routing: { mode: "suggest", maxParallel: 16, sessionReuse: "per-agent", management: "manager" },
    agents: [],
    ...overrides,
  };
}

test("capabilities default to empty deny lists for old configs", () => {
  const config = parseConfig(
    baseConfig({
      agents: [
        {
          id: "old",
          name: "Old",
          role: "custom",
          description: "",
          enabled: true,
          model: null,
          instructions: "",
          keywords: [],
        },
      ],
    }),
  );
  assert.deepEqual(config.agents[0].capabilities, { deniedSkills: [], deniedMcp: [], deniedPlugins: [] });
});

test("capabilities are trimmed and deduplicated; model variant preserved", () => {
  const agent = parseAgent({
    id: "coder",
    name: "Coder",
    role: "custom",
    model: { providerID: "opencode", modelID: "m1", variant: "high" },
    capabilities: {
      deniedSkills: [" opencode ", "opencode", "browser"],
      deniedMcp: ["git"],
      deniedPlugins: [],
    },
  });
  assert.equal(agent.model.variant, "high");
  assert.deepEqual(agent.capabilities.deniedSkills, ["opencode", "browser"]);
  assert.deepEqual(agent.capabilities.deniedMcp, ["git"]);
});

test("maxParallel accepts 16 and rejects 17", () => {
  assert.equal(parseConfig(baseConfig({ routing: { maxParallel: 16 } })).routing.maxParallel, 16);
  assert.throws(
    () => parseConfig(baseConfig({ routing: { maxParallel: 17 } })),
    (error) => error instanceof ConfigError && /maxParallel/.test(error.message),
  );
});

test("parseAgent rejects empty names", () => {
  assert.throws(() => parseAgent({ id: "x", name: "  ", role: "custom" }), ConfigError);
});
