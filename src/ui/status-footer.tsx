import { Show } from "solid-js";
import type { RunRecord } from "../config/types.js";

export function StatusFooter(props: { runs: RunRecord[] }) {
  const active = () =>
    props.runs.filter((run) => run.state === "queued" || run.state === "running").length;

  return (
    <Show when={active() > 0}>
      <text>{`◆ ${active()} subagent${active() === 1 ? "" : "s"} running`}</text>
    </Show>
  );
}
