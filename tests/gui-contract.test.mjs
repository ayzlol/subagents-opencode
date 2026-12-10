import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function block(source, start) {
  const from = source.indexOf(start);
  if (from < 0) return "";
  const end = source.indexOf("\n  },", from);
  return end < 0 ? source.slice(from) : source.slice(from, end);
}

function methodNames(file) {
  const source = readFileSync(path.join(root, file), "utf8");
  const methods = source.slice(source.indexOf("methods: {"), source.indexOf("events: {"));
  return [...methods.matchAll(/^ {4}([A-Za-z0-9_]+):\s*\{/gm)]
    .map((match) => match[1])
    .sort();
}

function eventNames(file) {
  const source = readFileSync(path.join(root, file), "utf8");
  const events = source.slice(source.indexOf("events: {"));
  return [...events.matchAll(/^ {4}([A-Za-z0-9_]+):\s*\{/gm)]
    .map((match) => match[1])
    .sort();
}

test("the GUI RPC contract lists every server method", () => {
  assert.deepEqual(methodNames("src/gui-contract.ts"), methodNames("src/rpc.ts"));
});

test("the GUI RPC contract lists every server event", () => {
  assert.deepEqual(eventNames("src/gui-contract.ts"), eventNames("src/rpc.ts"));
});
