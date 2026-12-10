import assert from "node:assert/strict";
import { test } from "node:test";
import { importBuild, makeAgent, makeConfig } from "./helpers.mjs";

const { suggestRoute, suggestRouteWithOptionalLLM } = await importBuild("core/router.js");

test("Turkish characters still produce a routing signal", () => {
  const agent = makeAgent("debugger", {
    description: "Hata ayıklama ve kök neden analizi",
    role: "debug",
  });
  const config = makeConfig([agent]);

  const suggestion = suggestRoute(config, "Hata ayıklama yap ve kök nedeni bul");

  assert.equal(suggestion.suggested, "debugger");
});

test("a task with no signal never calls the router model", async () => {
  const config = makeConfig(
    [
      makeAgent("coder", { description: "writes code", role: "custom" }),
      makeAgent("researcher", { description: "reads docs", role: "custom" }),
    ],
    {
      routerModel: { providerID: "opencode", modelID: "router" },
    },
  );
  let calls = 0;

  const suggestion = await suggestRouteWithOptionalLLM(
    {
      experimental: {
        generate: {
          text: async () => {
            calls += 1;
            return { text: '{"agent":"coder"}' };
          },
        },
      },
    },
    config,
    "unrelated words",
  );

  assert.equal(calls, 0);
  assert.equal(suggestion.source, "heuristic");
  assert.equal(suggestion.suggested, null);
});
