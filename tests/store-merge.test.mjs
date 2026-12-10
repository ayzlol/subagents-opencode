import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, readFile, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { importBuild, makeAgent, makeConfig } from "./helpers.mjs";

const { ConfigStore } = await importBuild("config/store.js");

async function dirs() {
  const root = await mkdtemp(path.join(tmpdir(), "subagents-store-"));
  const project = path.join(root, "project");
  const global = path.join(root, "global", "subagents.json");
  await mkdir(path.join(project, ".opencode"), { recursive: true });
  await mkdir(path.dirname(global), { recursive: true });
  return {
    root,
    project,
    projectFile: path.join(project, ".opencode", "subagents.json"),
    global,
  };
}

async function writeConfig(file, config) {
  await writeFile(file, `${JSON.stringify(config, null, 2)}\n`, "utf8");
}

async function readJSON(file) {
  return JSON.parse(await readFile(file, "utf8"));
}

test("project config overrides the shared config by id and routing", async () => {
  const { project, projectFile, global } = await dirs();
  await writeConfig(
    global,
    makeConfig([makeAgent("shared"), makeAgent("both", { name: "Shared Both" })], {
      mode: "auto",
    }),
  );
  await writeConfig(
    projectFile,
    makeConfig([makeAgent("both", { name: "Project Both" }), makeAgent("local")], {
      mode: "suggest",
    }),
  );

  const store = new ConfigStore(project, ".opencode/subagents.json", { globalPath: global });
  const loaded = await store.load();

  assert.deepEqual(
    loaded.config.agents.map((agent) => agent.id),
    ["shared", "both", "local"],
  );
  assert.equal(loaded.config.agents.find((agent) => agent.id === "both").name, "Project Both");
  assert.equal(loaded.config.routing.mode, "suggest");
  assert.equal(loaded.scopes.shared, "global");
  assert.equal(loaded.scopes.both, "project");
  assert.equal(loaded.scopes.local, "project");
  assert.equal(loaded.sources.global.agents, 2);
});

test("unchanged shared agents are not duplicated into the project file", async () => {
  const { project, projectFile, global } = await dirs();
  await writeConfig(global, makeConfig([makeAgent("shared"), makeAgent("both")]));
  await writeConfig(projectFile, makeConfig([makeAgent("both", { name: "Project Both" })]));

  const store = new ConfigStore(project, ".opencode/subagents.json", { globalPath: global });
  const loaded = await store.load();
  await store.save(loaded.config);

  const written = await readJSON(projectFile);
  assert.deepEqual(written.agents.map((agent) => agent.id), ["both"]);
});

test("editing an inherited agent writes a project override", async () => {
  const { project, projectFile, global } = await dirs();
  await writeConfig(global, makeConfig([makeAgent("shared")]));

  const store = new ConfigStore(project, ".opencode/subagents.json", { globalPath: global });
  const loaded = await store.load();
  const edited = {
    ...loaded.config.agents[0],
    name: "Edited",
    updatedAt: "2026-02-02T00:00:00.000Z",
  };
  await store.save({
    ...loaded.config,
    agents: loaded.config.agents.map((agent) => (agent.id === "shared" ? edited : agent)),
  });

  const written = await readJSON(projectFile);
  assert.deepEqual(written.agents.map((agent) => agent.id), ["shared"]);
  assert.equal(written.agents[0].name, "Edited");

  const reopened = await store.load();
  assert.equal(reopened.scopes.shared, "project");
  assert.equal(reopened.sources.global.agents, 1);
});

test("an unchanged shared agent save is a no-op in the project file", async () => {
  const { project, projectFile, global } = await dirs();
  await writeConfig(global, makeConfig([makeAgent("shared")]));

  const store = new ConfigStore(project, ".opencode/subagents.json", { globalPath: global });
  const loaded = await store.load();
  await store.save(loaded.config);

  const written = await readJSON(projectFile);
  assert.deepEqual(written.agents, []);
});

test("removing a shared agent deletes it from the shared file", async () => {
  const { project, projectFile, global } = await dirs();
  await writeConfig(global, makeConfig([makeAgent("shared"), makeAgent("keep")]));

  const store = new ConfigStore(project, ".opencode/subagents.json", { globalPath: global });
  await store.load();
  const loaded = await store.removeAgent("shared");

  assert.deepEqual(loaded.config.agents.map((agent) => agent.id), ["keep"]);
  assert.deepEqual((await readJSON(global)).agents.map((agent) => agent.id), ["keep"]);
  assert.equal(loaded.sources.global.exists, true);
  await assert.rejects(readFile(projectFile, "utf8"));
});

test("an invalid shared config warns but the project still loads", async () => {
  const { project, projectFile, global } = await dirs();
  await writeConfig(global, "{ broken");
  await writeConfig(projectFile, makeConfig([makeAgent("local")]));

  const store = new ConfigStore(project, ".opencode/subagents.json", { globalPath: global });
  const loaded = await store.load();

  assert.deepEqual(loaded.config.agents.map((agent) => agent.id), ["local"]);
  assert.equal(loaded.warnings.length, 1);
  assert.match(loaded.warnings[0], /Shared config ignored/);
});

test("without a shared path the store stays single-file", async () => {
  const { project, projectFile } = await dirs();
  await writeConfig(projectFile, makeConfig([makeAgent("local")]));

  const store = new ConfigStore(project);
  const loaded = await store.load();

  assert.equal(loaded.sources.global, null);
  assert.deepEqual(loaded.scopes, { local: "project" });
});

test("a project file without routing inherits the shared routing", async () => {
  const { project, projectFile, global } = await dirs();
  await writeConfig(global, makeConfig([makeAgent("shared")], { mode: "auto", maxParallel: 8 }));
  // Written without a routing key, as an older project file would be.
  await writeFile(
    projectFile,
    `${JSON.stringify({ version: 1, agents: [makeAgent("local")] }, null, 2)}\n`,
    "utf8",
  );

  const store = new ConfigStore(project, ".opencode/subagents.json", { globalPath: global });
  const loaded = await store.load();

  assert.equal(loaded.config.routing.mode, "auto");
  assert.equal(loaded.config.routing.maxParallel, 8);
  assert.deepEqual(loaded.config.agents.map((agent) => agent.id), ["shared", "local"]);
});

test("saving does not pin inherited routing into the project file", async () => {
  const { project, projectFile, global } = await dirs();
  await writeConfig(global, makeConfig([makeAgent("shared")], { mode: "auto" }));

  const store = new ConfigStore(project, ".opencode/subagents.json", { globalPath: global });
  const loaded = await store.load();
  await store.save({
    ...loaded.config,
    agents: [...loaded.config.agents, makeAgent("local")],
  });

  const written = await readJSON(projectFile);
  assert.equal("routing" in written, false);
  assert.deepEqual(written.agents.map((agent) => agent.id), ["local"]);

  const reopened = await store.load();
  assert.equal(reopened.config.routing.mode, "auto");
});

test("a project routing block overrides the shared routing", async () => {
  const { project, projectFile, global } = await dirs();
  await writeConfig(global, makeConfig([makeAgent("shared")], { mode: "auto" }));
  await writeConfig(projectFile, makeConfig([], { mode: "off" }));

  const store = new ConfigStore(project, ".opencode/subagents.json", { globalPath: global });
  const loaded = await store.load();

  assert.equal(loaded.config.routing.mode, "off");
});

test("changing routing persists a project routing block", async () => {
  const { project, projectFile, global } = await dirs();
  await writeConfig(global, makeConfig([makeAgent("shared")], { mode: "auto" }));

  const store = new ConfigStore(project, ".opencode/subagents.json", { globalPath: global });
  const loaded = await store.load();
  await store.save({
    ...loaded.config,
    routing: { ...loaded.config.routing, mode: "off" },
  });

  const written = await readJSON(projectFile);
  assert.equal(written.routing.mode, "off");

  const reopened = await store.load();
  assert.equal(reopened.config.routing.mode, "off");

  // A later save keeps the project routing pinned rather than dropping it.
  await store.save(reopened.config);
  assert.equal((await readJSON(projectFile)).routing.mode, "off");
});
