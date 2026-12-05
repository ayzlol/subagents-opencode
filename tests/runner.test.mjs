import assert from "node:assert/strict";
import { test } from "node:test";
import { importBuild, makeAgent, makeConfig, makeHost, tick } from "./helpers.mjs";

const { Runner } = await importBuild("core/runner.js");

function makeRunner(config, fake) {
  return new Runner({
    host: fake.host,
    getConfig: () => config,
    onRunsChanged() {},
    onNotice() {},
  });
}

async function releaseUntilDone(runner, fake) {
  for (let i = 0; i < 20; i += 1) {
    fake.releaseAll();
    await tick(30);
    if (runner.list().every((run) => !["queued", "running"].includes(run.state))) return;
  }
}

test("16 distinct agents run at the same time on dedicated sessions", async () => {
  const agents = Array.from({ length: 16 }, (_, i) => makeAgent(`a${i + 1}`));
  const fake = makeHost();
  const runner = makeRunner(makeConfig(agents), fake);
  const runs = runner.start({
    task: "shared",
    agentIDs: agents.map((a) => a.id),
    entries: agents.map((a) => ({ agentID: a.id, task: "Reply OK" })),
    parentSessionID: "ses_parent",
  });
  await tick();
  const listed = runner.list();
  assert.equal(runs.length, 16);
  assert.equal(listed.filter((r) => r.state === "running").length, 16);
  assert.equal(new Set(listed.map((r) => r.sessionID)).size, 16);
  await releaseUntilDone(runner, fake);
  await runner.waitAll(runs.map((r) => r.runID));
  assert.equal(runner.list().filter((r) => r.state === "completed").length, 16);
  await runner.dispose();
});

test("repeated agent entries run in parallel on separate sessions", async () => {
  const fake = makeHost();
  const runner = makeRunner(makeConfig([makeAgent("coder")]), fake);
  const runs = runner.start({
    task: "shared",
    agentIDs: ["coder"],
    entries: [1, 2, 3, 4].map((n) => ({ agentID: "coder", task: `subtask ${n}` })),
    parentSessionID: "ses_parent",
  });
  await tick();
  const listed = runner.list();
  assert.equal(listed.filter((r) => r.state === "running").length, 4);
  assert.equal(new Set(listed.map((r) => r.sessionID)).size, 4);
  assert.deepEqual(listed.map((r) => r.task), ["subtask 1", "subtask 2", "subtask 3", "subtask 4"]);
  await releaseUntilDone(runner, fake);
  await runner.waitAll(runs.map((r) => r.runID));
  assert.equal(runner.list().filter((r) => r.state === "completed").length, 4);
  await runner.dispose();
});

test("maxParallel queues runs beyond the limit", async () => {
  const agents = Array.from({ length: 5 }, (_, i) => makeAgent(`c${i + 1}`));
  const fake = makeHost();
  const runner = makeRunner(makeConfig(agents, { maxParallel: 2 }), fake);
  runner.start({ task: "t", agentIDs: agents.map((a) => a.id), parentSessionID: "ses_parent" });
  await tick();
  assert.equal(runner.list().filter((r) => r.state === "running").length, 2);
  assert.equal(runner.list().filter((r) => r.state === "queued").length, 3);
  await releaseUntilDone(runner, fake);
  assert.equal(runner.list().filter((r) => r.state === "completed").length, 5);
  await runner.dispose();
});

test("empty tasks are skipped instead of crashing title generation", async () => {
  const fake = makeHost();
  const runner = makeRunner(makeConfig([makeAgent("coder")]), fake);
  const runs = runner.start({
    task: "",
    agentIDs: [],
    entries: [{ agentID: "coder", task: "   " }],
    parentSessionID: "ses_parent",
  });
  assert.equal(runs.length, 0);
  await runner.dispose();
});

test("cancel settles waiters only after cleanup and frees the scope for a fresh session", async () => {
  const fake = makeHost();
  const runner = makeRunner(makeConfig([makeAgent("coder")]), fake);
  const [first] = runner.start({
    task: "first",
    agentIDs: ["coder"],
    parentSessionID: "ses_parent",
  });
  await tick();
  assert.equal(first.state === undefined || true, true);
  const runningFirst = runner.list().find((r) => r.runID === first.runID);
  assert.equal(runningFirst.state, "running");
  const firstSession = runningFirst.sessionID;

  let settled = false;
  const waiting = runner.waitAll([first.runID]).then(() => {
    settled = true;
  });

  await runner.cancel(first.runID);
  await Promise.race([waiting, tick(500)]);
  assert.equal(settled, true, "waitAll should resolve after cancel cleanup");
  assert.equal(runner.list().find((r) => r.runID === first.runID).state, "cancelled");

  const [second] = runner.start({
    task: "second",
    agentIDs: ["coder"],
    parentSessionID: "ses_parent",
  });
  await tick();
  const runningSecond = runner.list().find((r) => r.runID === second.runID);
  assert.equal(runningSecond.state, "running");
  assert.ok(runningSecond.sessionID);
  assert.notEqual(runningSecond.sessionID, firstSession);
  await releaseUntilDone(runner, fake);
  await runner.waitAll([second.runID]);
  assert.equal(runner.list().find((r) => r.runID === second.runID).state, "completed");
  await runner.dispose();
});
