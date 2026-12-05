import assert from "node:assert/strict";
import { test } from "node:test";
import { importBuild, makeAgent, makeConfig, makeHost, tick } from "./helpers.mjs";

const { extractActivity } = await importBuild("core/summary.js");
const { Runner } = await importBuild("core/runner.js");

test("extractActivity shows the running bash command (V2 shape)", () => {
  const context = {
    messages: [
      {
        type: "assistant",
        model: { providerID: "opencode", id: "m1" },
        content: [
          { type: "text", text: "Running the tests now." },
          { type: "tool", name: "bash", state: { status: "running", input: { command: "npm test 2>&1 | tail -20" } } },
        ],
      },
    ],
  };
  assert.equal(extractActivity(context), "bash: npm test 2>&1 | tail -20");
});

test("extractActivity shows the edited file (V1 shape)", () => {
  const context = {
    messages: [
      {
        info: { role: "assistant" },
        parts: [
          { type: "tool", tool: "edit", state: { status: "running", input: { filePath: "/repo/src/index.ts" } } },
        ],
      },
    ],
  };
  assert.equal(extractActivity(context), "edit: /repo/src/index.ts");
});

test("extractActivity prefers later assistant text over an earlier completed tool", () => {
  const context = {
    messages: [
      { type: "assistant", content: [{ type: "tool", name: "read", state: { status: "completed", input: { filePath: "a.ts" }, content: [] } }] },
      { type: "assistant", content: [{ type: "text", text: "I found the bug in the parser." }] },
    ],
  };
  assert.equal(extractActivity(context), "I found the bug in the parser.");
});

test("extractActivity handles streaming string input and empty contexts", () => {
  const streaming = {
    messages: [
      { type: "assistant", content: [{ type: "tool", name: "bash", state: { status: "streaming", input: "git status" } }] },
    ],
  };
  assert.equal(extractActivity(streaming), "bash: git status");
  assert.equal(extractActivity({}), null);
  assert.equal(extractActivity(null), null);
});

test("runner pollActivity fills the live activity line for a running run", async () => {
  const fake = makeHost({
    contextValue: {
      messages: [
        {
          type: "assistant",
          content: [
            { type: "tool", name: "bash", state: { status: "running", input: { command: "npm run build" } } },
          ],
        },
      ],
    },
  });
  const runner = new Runner({
    host: fake.host,
    getConfig: () => makeConfig([makeAgent("coder")]),
    onRunsChanged() {},
    onNotice() {},
  });
  const [run] = runner.start({ task: "build it", agentIDs: ["coder"], parentSessionID: "ses_parent" });
  await tick();
  assert.equal(runner.list()[0].state, "running");
  await runner.pollActivity();
  assert.equal(runner.list()[0].activity, "bash: npm run build");
  fake.releaseAll();
  await runner.waitAll([run.runID]);
  await runner.dispose();
});
