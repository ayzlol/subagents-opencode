import assert from "node:assert/strict";
import { test } from "node:test";
import { importBuild } from "./helpers.mjs";

const { buildAgentSystemPrompt } = await importBuild("core/agents.js");

test("empty rules produce no system prompt", () => {
  assert.equal(
    buildAgentSystemPrompt({ name: "Coder", role: "custom", instructions: "   \n  " }),
    "",
  );
});

test("rules are wrapped as mandatory instructions for the subagent", () => {
  const prompt = buildAgentSystemPrompt({
    name: "Coder",
    role: "debug",
    instructions: "Reproduce first.\nNever weaken a test.",
  });

  assert.match(prompt, /mandatory/i);
  assert.match(prompt, /<rules>/);
  assert.match(prompt, /Reproduce first\./);
  assert.match(prompt, /Never weaken a test\./);
  assert.match(prompt, /Coder/);
  assert.match(prompt, /debug/);
});
