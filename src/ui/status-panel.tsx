import { For, Show, createMemo, createSignal, onCleanup } from "solid-js";
import { SUMMARY_LIMIT, modelLabel, type RunRecord, type SubagentsConfig } from "../config/types.js";

export interface PanelInput {
  name: string;
  sessionID: string;
  width: number;
  presentation: "panel" | "fullscreen";
  focused: boolean;
  focus: () => void;
  close: () => void;
  toggleFullscreen: () => void;
}

const STATE_LABEL: Record<RunRecord["state"], string> = {
  queued: "○ queued",
  running: "◐ running",
  completed: "✓ completed",
  failed: "✕ failed",
  cancelled: "– cancelled",
};

function truncate(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

function elapsed(run: RunRecord, now: number): string {
  if (run.state !== "running" || !run.startedAt) return "";
  const seconds = Math.max(0, Math.floor((now - run.startedAt) / 1000));
  return `${seconds}s`;
}

function stateRank(state: RunRecord["state"]): number {
  if (state === "running") return 0;
  if (state === "queued") return 1;
  return 2;
}

export function StatusPanel(props: { panel: PanelInput; runs: RunRecord[]; config?: SubagentsConfig }) {
  const [now, setNow] = createSignal(Date.now());
  const timer = setInterval(() => setNow(Date.now()), 1000);
  onCleanup(() => clearInterval(timer));

  const activeCount = createMemo(
    () => props.runs.filter((run) => run.state === "queued" || run.state === "running").length,
  );

  const ordered = createMemo(() =>
    [...props.runs].sort((a, b) => {
      const rank = stateRank(a.state) - stateRank(b.state);
      if (rank !== 0) return rank;
      const aEnd = a.endedAt ?? a.startedAt ?? a.queuedAt;
      const bEnd = b.endedAt ?? b.startedAt ?? b.queuedAt;
      return bEnd - aEnd;
    }),
  );

  const routingMode = () => props.config?.routing.mode ?? "unknown";

  return (
    <box flexDirection="column" paddingLeft={1} paddingRight={1}>
      <text>{`Subagents  routing: ${routingMode()}  active: ${activeCount()}`}</text>
      <Show
        when={ordered().length > 0}
        fallback={<text>No subagent runs yet. Use /agents to start one.</text>}
      >
        <For each={ordered()}>
          {(run) => {
            const detail =
              run.state === "running" && run.activity
                ? `now: ${run.activity}`
                : (run.summary ?? run.error ?? "");
            return (
              <box flexDirection="column" marginTop={1}>
                <text>
                  {`${STATE_LABEL[run.state]}  ${truncate(run.agentName, 24)}  ${modelLabel(run.model)}${elapsed(run, now()) ? `  ${elapsed(run, now())}` : ""}`}
                </text>
                <text>{`task: ${truncate(run.task, 70)}`}</text>
                <Show when={detail.length > 0}>
                  <text>{truncate(detail, Math.min(SUMMARY_LIMIT, 140))}</text>
                </Show>
              </box>
            );
          }}
        </For>
      </Show>
    </box>
  );
}
