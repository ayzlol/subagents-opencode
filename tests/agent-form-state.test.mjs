import assert from "node:assert/strict";
import { test } from "node:test";
import { importBuild } from "./helpers.mjs";

const {
  FORM_FIELDS,
  createFormState,
  moveActive,
  beginEdit,
  endEdit,
  setFieldValue,
  toggleEnabled,
  setModel,
} = await importBuild("ui/agent-form-state.js");

test("new form starts at first field, clean, with defaults", () => {
  const s = createFormState();
  assert.equal(s.active, 0);
  assert.equal(s.dirty, false);
  assert.equal(FORM_FIELDS[0], "name");
  assert.equal(s.draft.enabled, true);
  assert.equal(FORM_FIELDS.includes("keywords"), false);
});

test("editing an existing agent prefills the draft", () => {
  const agent = {
    id: "x", name: "X", role: "debug", description: "", enabled: false,
    model: { providerID: "p", modelID: "m" }, instructions: "rule", keywords: ["k"],
  };
  const s = createFormState(agent);
  assert.equal(s.draft.name, "X");
  assert.equal(s.draft.enabled, false);
  assert.equal(s.dirty, false);
});

test("navigation wraps in both directions", () => {
  let s = createFormState();
  s = moveActive(s, -1);
  assert.equal(s.active, FORM_FIELDS.length - 1);
  s = moveActive(s, 1);
  assert.equal(s.active, 0);
});

test("setting a value trims, marks dirty, and reverting clears dirty", () => {
  const base = createFormState();
  let s = setFieldValue(base, "name", "  Coder  ");
  assert.equal(s.draft.name, "Coder");
  assert.equal(s.dirty, true);
  s = setFieldValue(s, "name", "Coder");
  assert.equal(s.dirty, true); // still differs from the original
  s = setFieldValue(s, "name", base.draft.name);
  assert.equal(s.dirty, false);
});

test("role accepts known roles only", () => {
  let s = createFormState();
  s = setFieldValue(s, "role", "debug");
  assert.equal(s.draft.role, "debug");
  s = setFieldValue(s, "role", "not-a-role");
  assert.equal(s.draft.role, "debug");
});

test("setFieldValue ignores fields with dedicated transitions", () => {
  const s = createFormState();
  assert.equal(setFieldValue(s, "enabled", "off").draft.enabled, true);
  assert.equal(setFieldValue(s, "model", "p/m").draft.model, s.draft.model);
});

test("toggle and model updates mark dirty and endEdit clears editing", () => {
  let s = createFormState();
  s = beginEdit(s);
  assert.equal(s.editing, true);
  s = toggleEnabled(s);
  assert.equal(s.draft.enabled, false);
  assert.equal(s.dirty, true);
  s = setModel(s, { providerID: "p", modelID: "m" });
  assert.equal(s.draft.model.modelID, "m");
  s = endEdit(s);
  assert.equal(s.editing, false);
});
