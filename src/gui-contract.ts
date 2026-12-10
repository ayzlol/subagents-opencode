/**
 * The RPC surface the desktop window calls on the server plugin.
 *
 * The client only reads `id`, the method names and the event names, so this
 * file intentionally has no imports: the desktop GUI bundle cannot require
 * `@opencode/plugin` or `effect` at runtime.
 */
export const SUBAGENTS_RPC = {
  id: "subagents",
  methods: {
    configGet: {},
    configReload: {},
    catalogGet: {},
    agentSave: {},
    agentDelete: {},
    agentToggle: {},
    routingSet: {},
    routeSuggest: {},
    runStart: {},
    runList: {},
    runCancel: {},
    runClear: {},
  },
  events: {
    runsChanged: {},
    configChanged: {},
    notice: {},
  },
} as const
