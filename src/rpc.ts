import { Rpc } from "@opencode/plugin/rpc";

const empty = { type: "object", additionalProperties: false } as const;
const object = { type: "object", additionalProperties: true } as const;

const modelRef = {
  type: "object",
  properties: {
    providerID: { type: "string", minLength: 1 },
    modelID: { type: "string", minLength: 1 },
    variant: { type: ["string", "null"] },
  },
  required: ["providerID", "modelID"],
  additionalProperties: false,
} as const;

const nullableModel = { anyOf: [modelRef, { type: "null" }] } as const;

/**
 * RPC contract shared by the server part, the TUI part, and any other client.
 *
 * Methods return whole snapshots so the TUI stays correct after reconnects;
 * mutations additionally broadcast `configChanged` or `runsChanged`.
 */
export const Subagents = Rpc.define({
  id: "subagents",
  methods: {
    configGet: {
      input: empty,
      output: object,
    },
    configReload: {
      input: empty,
      output: object,
    },
    catalogGet: {
      input: empty,
      output: object,
    },
    agentSave: {
      input: {
        type: "object",
        properties: { agent: object },
        required: ["agent"],
        additionalProperties: false,
      },
      output: object,
    },
    agentDelete: {
      input: {
        type: "object",
        properties: { id: { type: "string", minLength: 1 } },
        required: ["id"],
        additionalProperties: false,
      },
      output: object,
    },
    agentToggle: {
      input: {
        type: "object",
        properties: {
          id: { type: "string", minLength: 1 },
          enabled: { type: "boolean" },
        },
        required: ["id", "enabled"],
        additionalProperties: false,
      },
      output: object,
    },
    routingSet: {
      input: {
        type: "object",
        properties: {
          mode: { type: "string", enum: ["off", "suggest", "auto"] },
          management: { type: "string", enum: ["off", "manager", "cowork", "split"] },
          maxParallel: { type: "integer", minimum: 1, maximum: 16 },
          keepSessions: { type: "boolean" },
          sessionReuse: { type: "string", enum: ["off", "per-agent"] },
          runTimeoutMs: { type: "integer", minimum: 0, maximum: 7200000 },
          retryTransient: { type: "boolean" },
          routerModel: nullableModel,
        },
        additionalProperties: false,
      },
      output: object,
    },
    routeSuggest: {
      input: {
        type: "object",
        properties: { task: { type: "string", minLength: 1 } },
        required: ["task"],
        additionalProperties: false,
      },
      output: object,
    },
    runStart: {
      input: {
        type: "object",
        properties: {
          task: { type: "string", minLength: 1 },
          agentIDs: {
            type: "array",
            items: { type: "string", minLength: 1 },
            maxItems: 16,
          },
          parentSessionID: { type: "string" },
          mode: { type: "string", enum: ["manual", "auto"] },
          assignments: {
            type: "array",
            maxItems: 16,
            items: {
              type: "object",
              properties: {
                agent: { type: "string", minLength: 1 },
                task: { type: "string", minLength: 1 },
              },
              required: ["agent", "task"],
              additionalProperties: false,
            },
          },
        },
        additionalProperties: false,
      },
      output: object,
    },
    runList: {
      input: {
        type: "object",
        properties: { parentSessionID: { type: "string" } },
        additionalProperties: false,
      },
      output: object,
    },
    runCancel: {
      input: {
        type: "object",
        properties: { runID: { type: "string", minLength: 1 } },
        required: ["runID"],
        additionalProperties: false,
      },
      output: object,
    },
    runClear: {
      input: empty,
      output: object,
    },
  },
  events: {
    runsChanged: { schema: object },
    configChanged: { schema: object },
    notice: { schema: object },
  },
});
