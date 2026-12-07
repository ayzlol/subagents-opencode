import assert from "node:assert/strict";
import { test } from "node:test";
import { importBuild } from "./helpers.mjs";

const { collectModelOptions } = await importBuild("ui/model-catalog.js");

test("collects models from provider arrays with record models", () => {
  const data = [{ id: "opencode", name: "OpenCode", models: { "subq-savant-1.4-free": { name: "SubQ Savant 1.4" } } }];
  assert.deepEqual(collectModelOptions(data), [
    { providerID: "opencode", modelID: "subq-savant-1.4-free", name: "SubQ Savant 1.4", label: "opencode/subq-savant-1.4-free" },
  ]);
});

test("collects models from provider arrays with model arrays and string entries", () => {
  const data = [{ id: "groq", models: [{ id: "gpt-oss-20b", name: "GPT OSS 20B" }, "llama-3"] }];
  const out = collectModelOptions(data);
  assert.equal(out.length, 2);
  assert.equal(out[0].modelID, "gpt-oss-20b");
  assert.equal(out[1].label, "groq/llama-3");
});

test("collects models from a providers object wrapper and dedupes sorted", () => {
  const data = { providers: [
    { id: "b", models: { z: {}, a: {} } },
    { id: "a", models: {} },
  ] };
  const out = collectModelOptions(data);
  assert.deepEqual(out.map((o) => o.label), ["b/a", "b/z"]);
});

test("returns empty for missing or malformed data", () => {
  assert.deepEqual(collectModelOptions(undefined), []);
  assert.deepEqual(collectModelOptions(null), []);
  assert.deepEqual(collectModelOptions({ nope: true }), []);
});
