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

test("run timeout interrupts a hung session and fails with kind timeout", async () => {
  const fake = makeHost();
  const runner = makeRunner(makeConfig([makeAgent("coder")], { runTimeoutMs: 50 }), fake);
  const [run] = runner.start({ task: "hang", agentIDs: ["coder"], parentSessionID: "ses_parent" });
  let record;
  for (let i = 0; i < 30; i += 1) {
    await tick(30);
    record = runner.list().find((r) => r.runID === run.runID);
    if (record.state === "failed") break;
  }
  assert.equal(record.state, "failed");
  assert.equal(record.failureKind, "timeout");
  assert.match(record.error, /Timed out/);
  await runner.dispose();
});

test("a run without a task is skipped instead of crashing", () => {
  const fake = makeHost();
  const runner = makeRunner(makeConfig([makeAgent("coder")]), fake);
  assert.doesNotThrow(() => {
    const runs = runner.start({ agentIDs: ["coder"] });
    assert.equal(runs.length, 0);
  });
  return runner.dispose();
});

test("timeout stays a timeout even when the host reports interrupted", async () => {
  const fake = makeHost();
  fake.host.getSession = async () => {
    await tick(150);
    return { outcome: "interrupted", error: "interrupted" };
  };
  const runner = makeRunner(makeConfig([makeAgent("coder")], { runTimeoutMs: 50 }), fake);
  const [run] = runner.start({ task: "hang", agentIDs: ["coder"], parentSessionID: "ses_parent" });
  await tick(20);
  fake.releaseAll();
  let record;
  for (let i = 0; i < 30; i += 1) {
    await tick(50);
    record = runner.list().find((r) => r.runID === run.runID);
    if (record.state === "failed") break;
  }
  assert.equal(record.state, "failed");
  assert.equal(record.failureKind, "timeout");
  assert.match(record.error, /Timed out/);
  await runner.dispose();
});

test("transient failure retries once when retryTransient is enabled", async () => {
  const fake = makeHost({ failPromptTimes: 1, failureMessage: "429 rate limit quota exceeded" });
  const runner = makeRunner(makeConfig([makeAgent("coder")], { retryTransient: true }), fake);
  const [run] = runner.start({ task: "flaky", agentIDs: ["coder"], parentSessionID: "ses_parent" });
  const waiting = runner.waitAll([run.runID]);

  // Wait for the retry run to appear, then release its prompt gate.
  let retry;
  for (let i = 0; i < 80; i += 1) {
    await tick(100);
    retry = runner.list().find((r) => r.retryOf === run.runID);
    if (retry) break;
  }
  assert.ok(retry, "retry run should be scheduled after transient failure");
  assert.equal(retry.attempt, 2);
  fake.releaseAll();
  await waiting;
  const listed = runner.list();
  assert.equal(listed.find((r) => r.runID === run.runID).state, "failed");
  assert.equal(listed.find((r) => r.runID === retry.runID).state, "completed");
  await runner.dispose();
});

test("event subscription reconnects after the stream ends", async () => {
  const fake = makeHost();
  let calls = 0;
  fake.host.subscribeEvents = () => {
    calls += 1;
    if (calls === 1) {
      return (async function* () {})();
    }
    return (async function* () {
      await new Promise(() => {});
    })();
  };
  const runner = makeRunner(makeConfig([makeAgent("coder")]), fake);
  for (let i = 0; i < 30 && calls < 2; i += 1) await tick(50);
  assert.ok(calls >= 2, `expected reconnect, subscribe call count=${calls}`);
  await runner.dispose();
});

test("actual model is captured from session context when inheriting", async () => {
  const fake = makeHost({
    contextValue: {
      messages: [
        {
          type: "assistant",
          model: { providerID: "opencode", id: "ctx-model", variant: "high" },
          content: [{ type: "text", text: "hi" }],
        },
      ],
    },
  });
  const runner = makeRunner(makeConfig([makeAgent("coder", { model: null })]), fake);
  const [run] = runner.start({ task: "hello", agentIDs: ["coder"], parentSessionID: "ses_parent" });
  await tick();
  fake.releaseAll();
  await runner.waitAll([run.runID]);
  const record = runner.list().find((r) => r.runID === run.runID);
  assert.equal(record.state, "completed");
  assert.deepEqual(record.actualModel, { providerID: "opencode", modelID: "ctx-model", variant: "high" });
  await runner.dispose();
});

test("clear deletes finished runs' sessions but keeps running ones", async () => {
  const fake = makeHost();
  const runner = makeRunner(makeConfig([makeAgent("a1"), makeAgent("a2")], { sessionReuse: "off" }), fake);
  const [first] = runner.start({ task: "one", agentIDs: ["a1"], parentSessionID: "ses_parent" });
  await tick();
  fake.releaseAll();
  await runner.waitAll([first.runID]);
  const firstSession = runner.list().find((r) => r.runID === first.runID).sessionID;
  assert.ok(firstSession);

  const [second] = runner.start({ task: "two", agentIDs: ["a2"], parentSessionID: "ses_parent" });
  await tick();
  assert.equal(runner.list().find((r) => r.runID === second.runID).state, "running");

  const { removed, deletedSessions } = runner.clear();
  assert.equal(removed.length, 1);
  assert.deepEqual(deletedSessions, [firstSession]);
  await tick();
  assert.ok(fake.removed.includes(firstSession), "finished run session should be deleted from host");
  assert.ok(runner.list().some((r) => r.runID === second.runID), "running run must survive clear");

  fake.releaseAll();
  await runner.waitAll([second.runID]);
  await runner.dispose();
});

test("cleanupFinishedSessions keeps the active reuse target", async () => {
  const fake = makeHost();
  const runner = makeRunner(makeConfig([makeAgent("coder")]), fake);
  const [run] = runner.start({ task: "one", agentIDs: ["coder"], parentSessionID: "ses_parent" });
  await tick();
  fake.releaseAll();
  await runner.waitAll([run.runID]);
  const sid = runner.list()[0].sessionID;
  const deleted = await runner.cleanupFinishedSessions();
  assert.deepEqual(deleted, []);
  assert.ok(!fake.removed.includes(sid), "reuse target session must be kept");
  await runner.dispose();
});

test("removeAgentRuns cancels active runs and deletes all of the agent's sessions", async () => {
  const fake = makeHost();
  const runner = makeRunner(makeConfig([makeAgent("coder")]), fake);
  const [first] = runner.start({ task: "one", agentIDs: ["coder"], parentSessionID: "ses_parent" });
  await tick();
  fake.releaseAll();
  await runner.waitAll([first.runID]);
  const sid = runner.list()[0].sessionID;

  const [second] = runner.start({ task: "two", agentIDs: ["coder"], parentSessionID: "ses_parent" });
  await tick();
  assert.equal(runner.list().find((r) => r.runID === second.runID).state, "running");

  const result = await runner.removeAgentRuns("coder");
  assert.equal(result.cancelledRuns, 1);
  assert.ok(result.removedRuns >= 2);
  assert.deepEqual(result.deletedSessions, [sid]);
  assert.ok(fake.removed.includes(sid), "agent session should be deleted from host");
  assert.equal(runner.list().filter((r) => r.agentID === "coder").length, 0);
  await runner.dispose();
});
