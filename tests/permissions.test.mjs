import assert from "node:assert/strict";
import { test } from "node:test";
import { importBuild, makeAgent, makeConfig } from "./helpers.mjs";

const { capabilityPermissionRules, registerSubagentsTransform } = await importBuild("core/agents.js");

test("capability deny lists become permission rules for skills, MCP, and plugins", () => {
  const agent = makeAgent("coder", {
    capabilities: {
      deniedSkills: ["opencode"],
      deniedMcp: ["git"],
      deniedPlugins: ["some-plugin"],
    },
  });
  const rules = capabilityPermissionRules(agent);
  assert.ok(rules.some((r) => r.action === "skill" && r.resource === "opencode" && r.effect === "deny"));
  assert.ok(rules.some((r) => r.action === "skill.use" && r.resource === "opencode" && r.effect === "deny"));
  assert.ok(rules.some((r) => r.action === "mcp.use" && r.resource === "git" && r.effect === "deny"));
  assert.ok(rules.some((r) => r.action === "plugin.use" && r.resource === "some-plugin" && r.effect === "deny"));
});

test("empty capabilities produce no rules", () => {
  assert.deepEqual(capabilityPermissionRules(makeAgent("coder")), []);
});

test("agent transform appends deny rules idempotently", async () => {
  const agent = makeAgent("coder", {
    capabilities: { deniedSkills: ["opencode"], deniedMcp: [], deniedPlugins: [] },
  });
  const config = makeConfig([agent]);
  let callback;
  const ctx = {
    agent: {
      transform: async (cb) => {
        callback = cb;
        return { dispose() {} };
      },
    },
  };
  const state = { registeredIDs: new Set() };
  await registerSubagentsTransform(ctx, () => config, state);

  const draft = {
    permissions: [{ action: "*", resource: "*", effect: "allow" }],
  };
  const editor = {
    get: () => draft,
    update: (_id, updater) => updater(draft),
    remove: () => {},
  };

  callback(editor);
  const afterFirst = [...draft.permissions];
  callback(editor);
  assert.deepEqual(draft.permissions, afterFirst);
  assert.equal(draft.permissions.filter((r) => r.action === "skill" && r.resource === "opencode" && r.effect === "deny").length, 1);
  assert.equal(draft.model.id, "model-coder");
});
