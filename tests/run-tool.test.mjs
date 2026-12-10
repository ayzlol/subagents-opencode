import assert from "node:assert/strict";
import { test } from "node:test";
import { importBuild, makeAgent, makeConfig, makeHost, tick } from "./helpers.mjs";

const { resolveRunRequest, executeRunRequest } = await importBuild("core/run-tool.js");
const { Runner } = await importBuild("core/runner.js");

test("resolveRunRequest preserves duplicate assignments as separate entries", () => {
  const config = makeConfig([makeAgent("coder")]);
  const resolved = resolveRunRequest(
    config,
    {
      assignments: [
        { agent: "coder", task: "one" },
        { agent: "Coder", task: "two" },
      ],
    },
    { autoWhenUnset: false },
  );
  assert.equal(resolved.ok, true);
  assert.deepEqual(resolved.value.entries, [
    { agentID: "coder", task: "one" },
    { agentID: "coder", task: "two" },
  ]);
});

test("assignments override agents for the same subagent", () => {
  const config = makeConfig([makeAgent("coder")]);
  const resolved = resolveRunRequest(
    config,
    {
      task: "shared",
      agents: ["coder"],
      assignments: [{ agent: "Coder", task: "own subtask" }],
    },
    { autoWhenUnset: false },
  );
  assert.equal(resolved.ok, true);
  assert.deepEqual(resolved.value.entries, [{ agentID: "coder", task: "own subtask" }]);
});

test("resolveRunRequest rejects more than 16 entries", () => {
  const agents = Array.from({ length: 17 }, (_, i) => makeAgent(`a${i}`));
  const config = makeConfig(agents);
  const resolved = resolveRunRequest(
    config,
    { assignments: agents.map((a) => ({ agent: a.id, task: "t" })) },
    { autoWhenUnset: false },
  );
  assert.equal(resolved.ok, false);
  assert.match(resolved.error, /16/);
});

test("resolveRunRequest reports unknown and disabled agents explicitly", () => {
  const config = makeConfig([makeAgent("off", { enabled: false }), makeAgent("on")]);
  const unknown = resolveRunRequest(config, { task: "t", agents: ["nope"] }, { autoWhenUnset: false });
  assert.equal(unknown.ok, false);
  assert.match(unknown.error, /Unknown subagent "nope"/);
  const disabled = resolveRunRequest(config, { task: "t", agents: ["off"] }, { autoWhenUnset: false });
  assert.equal(disabled.ok, false);
  assert.match(disabled.error, /disabled/);
});

test("executeRunRequest runs and reports with a fake host", async () => {
  const fake = makeHost();
  const config = makeConfig([makeAgent("coder", { name: "Coder" })]);
  const runner = new Runner({
    host: fake.host,
    getConfig: () => config,
    onRunsChanged() {},
    onNotice() {},
  });
  const pending = executeRunRequest(
    runner,
    config,
    { task: "Reply OK", agents: ["coder"] },
    "ses_parent",
    undefined,
  );
  await tick();
  fake.releaseAll();
  const report = await pending;
  assert.match(report, /Coder/);
  assert.match(report, /completed/);
  await runner.dispose();
});
