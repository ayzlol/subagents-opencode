import { createSignal } from "solid-js";
import { Plugin } from "@opencode/plugin/tui";
import { Subagents } from "./rpc.js";
import type { RunRecord, SubagentsConfig } from "./config/types.js";
import { createAgentFlow, listAgents, openMainMenu, runFlow, type MenuDeps } from "./ui/menu.js";
import { StatusFooter } from "./ui/status-footer.js";
import { StatusPanel } from "./ui/status-panel.js";

type ApiResponse = {
  ok?: boolean;
  error?: string;
  config?: SubagentsConfig;
  runs?: RunRecord[];
  title?: string;
  message?: string;
  variant?: string;
  data?: unknown;
};

function asResponse(value: unknown): ApiResponse {
  if (typeof value !== "object" || value === null) return {};
  return value as ApiResponse;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return String(error);
}

export default Plugin.define({
  id: "subagents.tui",
  async setup(context) {
    const api = context.client.rpc(Subagents);
    const [runs, setRuns] = createSignal<RunRecord[]>([]);
    const [config, setConfig] = createSignal<SubagentsConfig | undefined>(undefined);
    const [lastError, setLastError] = createSignal<string>("");

    async function refresh() {
      try {
        const [runsResult, configResult] = await Promise.all([api.runList({}), api.configGet({})]);
        const runsRes = asResponse(runsResult);
        const configRes = asResponse(configResult);

        if (runsRes.ok && Array.isArray(runsRes.runs)) {
          setRuns(runsRes.runs);
        } else if (runsRes.ok === false) {
          throw new Error(runsRes.error ?? "Failed to load subagent runs.");
        }

        if (configRes.config) {
          setConfig(configRes.config);
        }

        if (configRes.error) {
          if (configRes.error !== lastError()) {
            setLastError(configRes.error);
            context.ui.toast.show({ message: configRes.error, variant: "warning" });
          }
        } else {
          setLastError("");
          if (configRes.ok === false) {
            throw new Error(configRes.error ?? "Failed to load subagent configuration.");
          }
        }
      } catch (error) {
        const message = errorMessage(error);
        setLastError(message);
        context.ui.toast.show({ message, variant: "error" });
      }
    }

    const deps: MenuDeps = {
      api: api as unknown as MenuDeps["api"],
      getConfig: config,
      setConfig: (value) => setConfig(value),
      getRuns: runs,
      setRuns: (value) => setRuns(value),
      refresh,
    };

    const unsubs: Array<() => void> = [];

    try {
      const stopRuns = api.events.on("runsChanged", () => {
        void refresh();
      });
      if (typeof stopRuns === "function") unsubs.push(stopRuns);
    } catch {
      // Event subscription is best-effort; setup should continue.
    }

    try {
      const stopConfig = api.events.on("configChanged", () => {
        void refresh();
      });
      if (typeof stopConfig === "function") unsubs.push(stopConfig);
    } catch {
      // Event subscription is best-effort; setup should continue.
    }

    try {
      const stopNotice = api.events.on("notice", (payload: unknown) => {
        const envelope = asResponse(payload);
        const notice = asResponse(envelope.data ?? envelope);
        const message =
          typeof notice.message === "string" && notice.message.length > 0
            ? notice.message
            : "Subagent notice.";
        const title = typeof notice.title === "string" ? notice.title : undefined;
        const variant =
          notice.variant === "success" ||
          notice.variant === "warning" ||
          notice.variant === "error" ||
          notice.variant === "info"
            ? notice.variant
            : "info";
        context.ui.toast.show({
          ...(title ? { title } : {}),
          message,
          variant,
        });
      });
      if (typeof stopNotice === "function") unsubs.push(stopNotice);
    } catch {
      // Event subscription is best-effort; setup should continue.
    }

    await refresh();

    const keymapLayer = context.keymap.layer(() => ({
      mode: "global",
      priority: 10,
      commands: [
        {
          id: "subagents.open",
          title: "Manage subagents",
          group: "Subagents",
          slash: { name: "agents", aliases: ["subagents"], arguments: true },
          enabled: true,
          palette: true,
          run: async (input?: string) => {
            const raw = typeof input === "string" ? input.trim() : "";
            const lower = raw.toLowerCase();

            if (lower === "") {
              await openMainMenu(context as unknown as Parameters<typeof openMainMenu>[0], deps);
              return;
            }

            if (lower === "status") {
              const opened = context.ui.panel.open("subagents.runs");
              if (!opened) {
                context.ui.toast.show({
                  message: "Open a session to view live subagent status.",
                  variant: "info",
                });
              }
              return;
            }

            if (lower === "new") {
              await createAgentFlow(context as unknown as Parameters<typeof createAgentFlow>[0], deps);
              return;
            }

            if (lower === "list") {
              await listAgents(context as unknown as Parameters<typeof listAgents>[0], deps);
              return;
            }

            if (lower === "run") {
              await runFlow(context as unknown as Parameters<typeof runFlow>[0], deps);
              return;
            }

            if (lower.startsWith("run ")) {
              const task = raw.slice(4).trim();
              await runFlow(context as unknown as Parameters<typeof runFlow>[0], deps, task.length > 0 ? task : undefined);
              return;
            }

            await runFlow(context as unknown as Parameters<typeof runFlow>[0], deps, raw);
          },
        },
      ],
    }));

    unsubs.push(
      context.ui.slot({
        append: "home.footer.status",
        render: () => <StatusFooter runs={runs()} />,
      }),
    );

    unsubs.push(
      context.ui.slot({
        append: "prompt.footer.status",
        render: () => <StatusFooter runs={runs()} />,
      }),
    );

    unsubs.push(
      context.ui.slot({
        append: "session.panel",
        render: (panel) =>
          panel.name === "subagents.runs" ? (
            <StatusPanel panel={panel} runs={runs()} config={config()} />
          ) : null,
      }),
    );

    return () => {
      for (const unsub of unsubs) {
        try {
          unsub();
        } catch {
          // Ignore cleanup errors.
        }
      }
      if (typeof keymapLayer === "function") {
        try {
          (keymapLayer as () => void)();
        } catch {
          // Ignore cleanup errors.
        }
      }
    };
  },
});
