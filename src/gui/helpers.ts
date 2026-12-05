/**
 * Pure presentation helpers for the desktop GUI: styles, team-mode options,
 * stable-reference merging for polling refreshes, and run status formatting.
 * Kept JSX-free so the GUI bundle can transpile this module directly.
 */

type Any = Record<string, any>

export const TEAM_MODES = [
  { value: "off", label: "Off", detail: "No team policy; agents run only when you ask." },
  { value: "manager", label: "Manager", detail: "AI plans, delegates and reviews the team." },
  { value: "cowork", label: "Cowork", detail: "AI works alongside the agents on the same project." },
  { value: "split", label: "Split", detail: "Every agent gets its own independent subtask." },
] as const

export function teamModeValue(value: unknown) {
  return TEAM_MODES.some((mode) => mode.value === value) ? String(value) : "manager"
}

export function teamModeLabel(value: unknown) {
  const current = teamModeValue(value)
  return TEAM_MODES.find((mode) => mode.value === current)?.label ?? "Manager"
}

export const ROLES = ["research", "debug", "code-review", "testing", "custom"] as const

export const rowStyle = {
  display: "flex",
  "align-items": "flex-start",
  gap: "12px",
  padding: "12px",
  "border-radius": "12px",
  border: "1px solid rgba(128, 128, 128, 0.22)",
  "background-color": "rgba(127, 127, 127, 0.05)",
  "margin-bottom": "8px",
} as const

export const sectionStyle = {
  padding: "16px 14px",
  "border-radius": "14px",
  border: "1px solid rgba(128, 128, 128, 0.20)",
  "background-color": "rgba(127, 127, 127, 0.04)",
  "margin-bottom": "12px",
} as const

export const headingStyle = {
  "font-weight": 650,
  "font-size": "15px",
  "margin-bottom": "4px",
} as const

export const badgeStyle = {
  display: "inline-flex",
  "align-items": "center",
  padding: "1px 8px",
  "border-radius": "999px",
  "font-size": "11px",
  border: "1px solid rgba(128,128,128,0.30)",
  "white-space": "nowrap",
} as const

export function sameJson(a: unknown, b: unknown) {
  try {
    return JSON.stringify(a) === JSON.stringify(b)
  } catch {
    return false
  }
}

/**
 * Reuse previous object identities when a poll returns equal data. Solid's
 * <For> keys rows by reference, so fresh objects on every refresh recreated
 * the list DOM and reset the dialog scroll position to the top.
 */
export function mergeConfigRefs(previous: Any | undefined, next: Any) {
  if (!previous) return next
  if (sameJson(previous.routing, next.routing) && Array.isArray(next.agents)) {
    const mergedAgents = next.agents.map((agent: Any) => {
      const old = (previous.agents ?? []).find((entry: Any) => entry?.id === agent?.id)
      return old && sameJson(old, agent) ? old : agent
    })
    const allSame =
      mergedAgents.length === (previous.agents ?? []).length &&
      mergedAgents.every((entry: Any, index: number) => entry === previous.agents[index])
    if (allSame && previous.version === next.version) return previous
    return { ...next, agents: mergedAgents }
  }
  return next
}

export function mergeRunRefs(previous: Any[], next: Any[]) {
  const merged = next.map((run: Any) => {
    const old = previous.find((entry) => entry?.runID === run?.runID)
    return old && sameJson(old, run) ? old : run
  })
  const allSame = merged.length === previous.length && merged.every((entry, index) => entry === previous[index])
  return allSame ? previous : merged
}

export function fmtDuration(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000))
  if (total < 60) return `${total}s`
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`
}

export function runTiming(run: Any) {
  const now = Date.now()
  if (run.state === "queued") return `${fmtDuration(now - (run.queuedAt ?? now))} in queue`
  if (run.state === "running") return `${run.phase ? `${run.phase} · ` : ""}${fmtDuration(now - (run.startedAt ?? run.queuedAt ?? now))}`
  if (run.endedAt && run.startedAt) return `took ${fmtDuration(run.endedAt - run.startedAt)}`
  if (run.endedAt && run.queuedAt) return `finished after ${fmtDuration(run.endedAt - run.queuedAt)}`
  return ""
}

export function failureLabel(kind: unknown) {
  if (kind === "rate_limit") return "Rate limit / quota"
  if (kind === "model_unavailable") return "Model unavailable"
  if (kind === "model_not_found") return "Model not found"
  if (kind === "timeout") return "Timed out"
  return ""
}

export const labelStyle = {
  "font-size": "12px",
  opacity: 0.72,
} as const

export function sessionReuseValue(routing: Any) {
  if (routing?.sessionReuse === "off" || routing?.sessionReuse === "per-agent") return routing.sessionReuse
  return routing?.keepSessions === false ? "off" : "per-agent"
}

export function stateLabel(state: string) {
  if (state === "running") return "Running"
  if (state === "queued") return "Queued"
  if (state === "completed" || state === "done") return "Completed"
  if (state === "failed" || state === "error") return "Failed"
  if (state === "cancelled") return "Cancelled"
  return state || "Unknown"
}

export function stateColors(state: string) {
  if (state === "running") return { border: "rgba(66,133,244,0.55)", background: "rgba(66,133,244,0.14)", color: "inherit" }
  if (state === "queued") return { border: "rgba(234,179,8,0.55)", background: "rgba(234,179,8,0.14)", color: "inherit" }
  if (state === "completed" || state === "done") return { border: "rgba(34,197,94,0.55)", background: "rgba(34,197,94,0.14)", color: "inherit" }
  if (state === "failed" || state === "error") return { border: "rgba(214,69,69,0.55)", background: "rgba(214,69,69,0.14)", color: "inherit" }
  return { border: "rgba(128,128,128,0.30)", background: "transparent", color: "inherit" }
}
