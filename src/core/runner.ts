import { agentIDFor, MAX_PARALLEL, toSdkModel, type ModelRef, type RunRecord, type RunState, type SubagentConfig, type SubagentsConfig } from "../config/types.js";
import { extractActivity, extractModelRef, extractSummary } from "./summary.js";

export interface RunnerHost {
  subscribeEvents?: (options: {
    types: string[];
    signal: AbortSignal;
  }) => AsyncIterable<{ type: string; data?: Record<string, unknown> }> | Promise<AsyncIterable<{ type: string; data?: Record<string, unknown> }>>;
  createSession: (input: {
    parentID?: string;
    title?: string;
    agent?: string;
    model?: { providerID: string; id: string; variant?: string };
  }) => Promise<{ id: string; model?: unknown }>;
  getSession: (input: { sessionID: string }) => Promise<{ outcome?: string; model?: unknown } | undefined>;
  promptSession: (input: { sessionID: string; text: string }) => Promise<void>;
  waitSession: (input: { sessionID: string }) => Promise<void>;
  contextSession: (input: { sessionID: string }) => Promise<unknown>;
  interruptSession: (input: { sessionID: string }) => Promise<void>;
  removeSession: (input: { sessionID: string }) => Promise<void>;
}

interface RunnerOptions {
  host: RunnerHost;
  getConfig: () => SubagentsConfig;
  onRunsChanged: (runs: RunRecord[]) => void | Promise<void>;
  onNotice: (notice: { title: string; message: string; variant: string }) => void | Promise<void>;
}

interface StartInput {
  task: string;
  agentIDs: string[];
  parentSessionID?: string;
  /** Per-agent overrides for the shared task, keyed by agent config id. */
  tasks?: Record<string, string>;
  /**
   * One entry per run. Unlike `agentIDs`, entries may repeat an agent with a
   * different task; repeated agents get dedicated (non-reused) sessions so
   * they can run in parallel.
   */
  entries?: { agentID: string; task?: string }[];
}

interface InternalRun {
  record: RunRecord;
  agent: SubagentConfig;
  settlePromise: Promise<void>;
  resolveSettled: () => void;
  cleaned: boolean;
  /** True when the same agent appears more than once in one batch. */
  dedicatedSession: boolean;
  /** True between cancel() and session cleanup finishing; blocks scope reuse. */
  cleanupPending: boolean;
  attempt: number;
  timedOut: boolean;
}

const MAX_RETAINED_TERMINAL_RUNS = 200;
const RETRY_DELAY_MS = 5000;
const MAX_ATTEMPTS = 2;
const RECONNECT_DELAYS_MS = [100, 500, 2000, 5000, 10000];
const ACTIVITY_POLL_MS = 1500;

const TERMINAL: ReadonlySet<RunState> = new Set(["completed", "failed", "cancelled"]);

function isTerminal(state: RunState): boolean {
  return TERMINAL.has(state);
}

function errorFromEvent(value: unknown, depth = 0): string | undefined {
  if (typeof value === "string" && value.trim().length > 0) return value.trim();
  if (depth > 3 || typeof value !== "object" || value === null) return undefined;
  const record = value as Record<string, unknown>;
  for (const key of ["message", "reason", "title", "error", "data"]) {
    const nested = record[key];
    if (typeof nested === "string" && nested.trim().length > 0) return nested.trim();
    const found = errorFromEvent(nested, depth + 1);
    if (found) return found;
  }
  return undefined;
}

function classifyFailure(message: string | undefined): "rate_limit" | "model_unavailable" | "model_not_found" | "timeout" | "other" | undefined {
  if (!message) return undefined;
  const m = message.toLowerCase();
  if (m.includes("timed out") || m.includes("timeout")) return "timeout";
  if (m.includes("rate limit") || m.includes("usage limit") || m.includes("quota") || m.includes("too many requests") || m.includes("429")) return "rate_limit";
  if (m.includes("model not found") || m.includes("provider model not found") || (m.includes("not found") && m.includes("model"))) return "model_not_found";
  if (m.includes("model unavailable") || m.includes("no longer available") || m.includes("unavailable") || m.includes("404")) return "model_unavailable";
  return "other";
}

function normalizeActualModel(value: unknown): ModelRef | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const providerID = typeof record.providerID === "string" ? record.providerID : "";
  const modelID = typeof record.id === "string" && record.id ? record.id : typeof record.modelID === "string" ? record.modelID : "";
  if (providerID && modelID) {
    return {
      providerID,
      modelID,
      ...(typeof record.variant === "string" && record.variant ? { variant: record.variant } : {}),
    };
  }
  const nested = normalizeActualModel(record.model) ?? normalizeActualModel(record.data);
  return nested;
}

function titleFor(agentName: string, task: string): string {
  const slice = String(task ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  return `[subagent] ${agentName}: ${slice}`;
}

export class Runner {
  private readonly host: RunnerHost;
  private readonly getConfig: () => SubagentsConfig;
  private readonly onRunsChanged: (runs: RunRecord[]) => void | Promise<void>;
  private readonly onNotice: (notice: { title: string; message: string; variant: string }) => void | Promise<void>;
  private readonly runs = new Map<string, InternalRun>();
  private readonly queue: string[] = [];
  private readonly reuseSessions = new Map<string, { sessionID: string; modelKey: string }>();
  private readonly abort = new AbortController();
  private pumpScheduled = false;
  private disposed = false;
  private counter = 0;
  private readonly retryTimers = new Set<ReturnType<typeof setTimeout>>();
  private activityTimer: ReturnType<typeof setInterval> | undefined;
  private pollingActivity = false;

  constructor(options: RunnerOptions) {
    this.host = options.host;
    this.getConfig = options.getConfig;
    this.onRunsChanged = options.onRunsChanged;
    this.onNotice = options.onNotice;
    this.startSubscription();
    this.activityTimer = setInterval(() => {
      void this.pollActivity();
    }, ACTIVITY_POLL_MS);
    (this.activityTimer as unknown as { unref?: () => void }).unref?.();
  }

  start(input: StartInput): RunRecord[] {
    if (this.disposed) return [];
    const config = this.getConfig();
    const created: RunRecord[] = [];

    const requested: { agentID: string; task: string }[] = (input.entries && input.entries.length > 0
      ? input.entries.map((entry) => ({ agentID: entry.agentID, task: entry.task?.trim() || input.tasks?.[entry.agentID]?.trim() || input.task }))
      : input.agentIDs.map((agentID) => ({ agentID, task: input.tasks?.[agentID]?.trim() || input.task })))
      .map((item) => ({ agentID: item.agentID, task: (item.task ?? "").trim() }))
      .filter((item) => item.task.length > 0);

    const groupID = requested.length > 1 ? `grp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}` : undefined;
    const counts = new Map<string, number>();
    for (const item of requested) counts.set(item.agentID, (counts.get(item.agentID) ?? 0) + 1);

    for (const item of requested) {
      const agent = config.agents.find((entry) => entry.id === item.agentID);
      if (!agent || !agent.enabled) continue;

      const runID = `run_${Date.now().toString(36)}_${++this.counter}`;
      const record: RunRecord = {
        runID,
        ...(groupID ? { groupID } : {}),
        agentID: agent.id,
        agentName: agent.name,
        model: agent.model ? { ...agent.model } : null,
        task: item.task,
        state: "queued",
        phase: "waiting for a slot",
        attempt: 1,
        ...(input.parentSessionID ? { parentSessionID: input.parentSessionID } : {}),
        queuedAt: Date.now(),
      };

      let resolveSettled: () => void = () => undefined;
      const settlePromise = new Promise<void>((resolve) => {
        resolveSettled = resolve;
      });

      const dedicatedSession = (counts.get(agent.id) ?? 0) > 1;
      this.runs.set(runID, { record, agent, settlePromise, resolveSettled, cleaned: false, dedicatedSession, cleanupPending: false, attempt: 1, timedOut: false });
      this.queue.push(runID);
      created.push({ ...record });
    }

    if (created.length > 0) {
      void this.emitRunsChanged();
      this.schedulePump();
    }

    return created;
  }

  list(parentSessionID?: string): RunRecord[] {
    const records = [...this.runs.values()].map((entry) => ({ ...entry.record }));
    records.sort((a, b) => a.queuedAt - b.queuedAt);
    if (!parentSessionID) return records;
    return records.filter((record) => record.parentSessionID === parentSessionID);
  }

  async cancel(runID: string): Promise<RunRecord | undefined> {
    const entry = this.runs.get(runID);
    if (!entry) return undefined;
    const record = entry.record;

    if (record.state === "queued") {
      this.removeFromQueue(runID);
      this.setState(entry, "cancelled", { endedAt: Date.now() });
      entry.resolveSettled();
      return { ...record };
    }

    if (record.state === "running") {
      // Keep the scope reserved until cleanup finishes so a sibling run
      // cannot reuse/interfere with the session being torn down.
      entry.cleanupPending = true;
      this.setState(entry, "cancelled", { endedAt: Date.now() });
      if (record.sessionID) {
        const sid = record.sessionID;
        if (this.isReuseEnabled()) {
          this.evictReuse(this.reuseScope(record), sid);
        }
        try {
          await this.host.interruptSession({ sessionID: sid });
        } catch {
          // Best effort; terminal state is already recorded.
        }
        if (this.isReuseEnabled()) {
          await this.safeRemoveSession(sid);
        }
      }
      return { ...record };
    }

    return { ...record };
  }

  /**
   * Remove finished runs AND delete their sessions from the host.
   * Sessions still registered as a per-agent reuse target are evicted
   * first so the next run creates a fresh session.
   */
  clear(): { removed: RunRecord[]; deletedSessions: string[] } {
    const removed: RunRecord[] = [];
    const deletedSessions: string[] = [];
    for (const [runID, entry] of this.runs) {
      if (!isTerminal(entry.record.state)) continue;
      removed.push({ ...entry.record });
      this.runs.delete(runID);
      const sid = entry.record.sessionID;
      if (sid && !deletedSessions.includes(sid)) {
        deletedSessions.push(sid);
        this.evictReuseBySession(sid);
        void this.safeRemoveSession(sid);
      }
    }
    if (removed.length > 0) void this.emitRunsChanged();
    return { removed, deletedSessions };
  }

  /** Delete sessions of finished runs, keeping any active reuse target. */
  async cleanupFinishedSessions(): Promise<string[]> {
    const targets = new Set<string>();
    for (const value of this.reuseSessions.values()) targets.add(value.sessionID);
    const deleted: string[] = [];
    for (const entry of this.runs.values()) {
      const sid = entry.record.sessionID;
      if (!sid || !isTerminal(entry.record.state) || targets.has(sid) || deleted.includes(sid)) continue;
      deleted.push(sid);
      this.evictReuseBySession(sid);
      await this.safeRemoveSession(sid);
    }
    return deleted;
  }

  /**
   * Cancel any active runs of an agent, drop all of its run records, and
   * delete its sessions (including reuse targets). Used when the agent
   * itself is deleted so no orphan sessions stay in the sidebar.
   */
  async removeAgentRuns(agentID: string): Promise<{ cancelledRuns: number; removedRuns: number; deletedSessions: string[] }> {
    let cancelledRuns = 0;
    for (const entry of [...this.runs.values()]) {
      if (entry.record.agentID !== agentID) continue;
      if (entry.record.state === "queued" || entry.record.state === "running") {
        await this.cancel(entry.record.runID);
        cancelledRuns += 1;
      }
    }
    const deletedSessions: string[] = [];
    let removedRuns = 0;
    for (const [runID, entry] of [...this.runs.entries()]) {
      if (entry.record.agentID !== agentID || !isTerminal(entry.record.state)) continue;
      removedRuns += 1;
      this.runs.delete(runID);
      const sid = entry.record.sessionID;
      if (sid && !deletedSessions.includes(sid)) {
        deletedSessions.push(sid);
        this.evictReuseBySession(sid);
        await this.safeRemoveSession(sid);
      }
    }
    if (removedRuns > 0) void this.emitRunsChanged();
    return { cancelledRuns, removedRuns, deletedSessions };
  }

  private evictReuseBySession(sessionID: string): void {
    for (const [scope, mapped] of this.reuseSessions) {
      if (mapped.sessionID === sessionID) this.reuseSessions.delete(scope);
    }
  }

  async waitAll(runIDs: string[]): Promise<void> {
    const waits = runIDs
      .map((runID) => this.runs.get(runID))
      .filter((entry): entry is InternalRun => entry !== undefined)
      .map((entry) => entry.settlePromise);
    await Promise.all(waits);
  }

  kick(): void {
    this.schedulePump();
  }

  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    this.abort.abort();
    for (const entry of this.runs.values()) {
      if (entry.record.state !== "running" || !entry.record.sessionID) continue;
      if (this.isReuseEnabled()) {
        this.evictReuse(this.reuseScope(entry.record), entry.record.sessionID);
      }
      void this.host.interruptSession({ sessionID: entry.record.sessionID }).catch(() => undefined);
    }
    if (this.activityTimer) clearInterval(this.activityTimer);
    this.activityTimer = undefined;
    this.reuseSessions.clear();
    for (const timer of this.retryTimers) clearTimeout(timer);
    this.retryTimers.clear();
    for (const entry of this.runs.values()) entry.resolveSettled();
  }

  private schedulePump(): void {
    if (this.pumpScheduled || this.disposed) return;
    this.pumpScheduled = true;
    queueMicrotask(() => {
      this.pumpScheduled = false;
      void this.pump();
    });
  }

  private runningCount(): number {
    let count = 0;
    for (const entry of this.runs.values()) {
      if (entry.record.state === "running") count += 1;
    }
    return count;
  }

  private async pump(): Promise<void> {
    if (this.disposed) return;
    const maxParallel = Math.min(MAX_PARALLEL, Math.max(1, this.getConfig().routing.maxParallel || 1));
    const reuseEnabled = this.isReuseEnabled();

    for (let i = 0; i < this.queue.length && !this.disposed && this.runningCount() < maxParallel; ) {
      const runID = this.queue[i];
      if (!runID) {
        this.queue.splice(i, 1);
        continue;
      }
      const entry = this.runs.get(runID);
      if (!entry || entry.record.state !== "queued") {
        this.queue.splice(i, 1);
        continue;
      }
      if (reuseEnabled && !entry.dedicatedSession && this.busyScope(this.reuseScope(entry.record))) {
        i += 1;
        continue;
      }
      this.queue.splice(i, 1);
      this.setState(entry, "running", { startedAt: Date.now() });
      void this.executeRun(entry);
    }
  }

  private async executeRun(entry: InternalRun): Promise<void> {
    const { record, agent } = entry;
    let reused = false;
    let createdForRun = false;
    let timeoutTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const config = this.getConfig();
      const liveAgent = config.agents.find((candidate) => candidate.id === agent.id) ?? agent;
      if (!liveAgent.enabled) {
        this.setState(entry, "failed", { error: "Subagent is disabled.", endedAt: Date.now() });
        return;
      }
      // Use the agent's latest saved identity/model, not the queued snapshot.
      record.agentName = liveAgent.name;
      record.model = liveAgent.model ? { ...liveAgent.model } : null;
      this.setPhase(entry, "starting session");

      const timeoutMs = config.routing.runTimeoutMs ?? 0;
      if (timeoutMs > 0 && Number.isFinite(timeoutMs)) {
        timeoutTimer = setTimeout(() => {
          entry.timedOut = true;
          if (!isTerminal(record.state)) this.setPhase(entry, "timed out, stopping");
          const sid = record.sessionID;
          if (sid) void this.host.interruptSession({ sessionID: sid }).catch(() => undefined);
        }, timeoutMs);
      }
      const failTimedOut = async () => {
        const sid = record.sessionID;
        if (reuseEnabled) {
          this.evictReuse(scope, sid);
          if (sid) await this.safeRemoveSession(sid);
        }
        this.setState(entry, "failed", {
          error: `Timed out after ${Math.round(timeoutMs / 1000)}s.`,
          failureKind: "timeout",
          endedAt: Date.now(),
        });
      };

      const reuseEnabled = config.routing.sessionReuse === "per-agent" && !entry.dedicatedSession;
      const scope = this.reuseScope(record);
      const key = this.modelKey(record.model ?? null);
      let sessionID: string | undefined;

      if (reuseEnabled) {
        const existing = this.reuseSessions.get(scope);
        if (existing) {
          if (existing.modelKey !== key) {
            this.evictReuse(scope, existing.sessionID);
            await this.safeRemoveSession(existing.sessionID);
          } else if (this.busyScope(scope, record.runID)) {
            // Defensive: another run owns this scope; do not evict or reuse its session.
            sessionID = undefined;
          } else {
            sessionID = existing.sessionID;
            reused = true;
          }
        }
      }

      const ensureSession = async (): Promise<string> => {
        const session = await this.host.createSession({
          ...(record.parentSessionID ? { parentID: record.parentSessionID } : {}),
          title: titleFor(record.agentName, record.task),
          agent: agentIDFor(record.agentID),
          ...(record.model ? { model: toSdkModel(record.model) } : {}),
        });
        sessionID = session.id;
        createdForRun = true;
        reused = false;
        const actual = normalizeActualModel(session.model);
        if (actual) record.actualModel = actual;
        if (reuseEnabled && !this.busyScope(scope, record.runID)) {
          this.reuseSessions.set(scope, { sessionID: session.id, modelKey: key });
        }
        void this.emitRunsChanged();
        return session.id;
      };

      if (!sessionID) await ensureSession();

      record.sessionID = sessionID;
      if (record.state === "cancelled") {
        if (reuseEnabled) this.evictReuse(scope, sessionID);
        if (sessionID && (!reuseEnabled || createdForRun)) await this.safeRemoveSession(sessionID);
        return;
      }

      const promptOnce = async () => {
        this.setPhase(entry, "sending task");
        const siblings = Array.from(this.runs.values())
          .map((e) => e.record)
          .filter((r) => r.groupID && record.groupID && r.groupID === record.groupID && r.runID !== record.runID)
          .map((r) => `${r.agentName} (${r.state})`)
          .slice(0, 12);
        const team = record.groupID
          ? `\n\n[Team context]\n- group: ${record.groupID}\n- teammates: ${siblings.join(", ") || "none"}\n- coordination file: .opencode/subagents.team.${record.groupID}.jsonl\n- if you get blocked or make a decision others need, append one JSON line: {"from":"${record.agentName}","kind":"note|blocked|done","message":"..."}\n- check that file for teammate notes when useful.`
          : "";
        await this.host.promptSession({ sessionID: sessionID!, text: record.task + team });
      };

      void this.pollActivity();
      try {
        await promptOnce();
      } catch (err) {
        if (isTerminal(record.state)) return;
        if (entry.timedOut) {
          failTimedOut();
          return;
        }
        if (reuseEnabled && reused) {
          this.evictReuse(scope, sessionID);
          await ensureSession();
          record.sessionID = sessionID;
          if (isTerminal(record.state)) {
            this.evictReuse(scope, sessionID);
            if (sessionID) await this.safeRemoveSession(sessionID);
            return;
          }
          await promptOnce();
        } else {
          throw err;
        }
      }

      if (isTerminal(record.state)) return;
      if (entry.timedOut) {
        failTimedOut();
        return;
      }
      this.setPhase(entry, "waiting for reply");
      await this.host.waitSession({ sessionID: sessionID! }).catch(() => undefined);
      if (isTerminal(record.state)) return;
      if (entry.timedOut) {
        failTimedOut();
        return;
      }
      this.setPhase(entry, "reading result");

      const infoRaw = await this.host.getSession({ sessionID: sessionID! }).catch(() => undefined) as any;
      const info = infoRaw?.data && typeof infoRaw.data === "object" && ("outcome" in infoRaw.data || "model" in infoRaw.data) ? infoRaw.data : infoRaw;
      const infoModel = normalizeActualModel(info?.model ?? infoRaw);
      if (infoModel) record.actualModel = infoModel;
      if (info?.outcome === "failed") {
        if (entry.timedOut) {
          await failTimedOut();
          return;
        }
        if (reuseEnabled) {
          this.evictReuse(scope, sessionID);
          if (sessionID) await this.safeRemoveSession(sessionID);
        }
        const detail = errorFromEvent(info?.error) ?? errorFromEvent(info) ?? "Subagent run failed.";
        await this.finalizeFromContext(entry, "failed", detail);
        return;
      }
      if (info?.outcome === "interrupted") {
        if (entry.timedOut) {
          await failTimedOut();
          return;
        }
        if (reuseEnabled) {
          this.evictReuse(scope, sessionID);
          if (sessionID) await this.safeRemoveSession(sessionID);
        }
        const detail = errorFromEvent(info?.error) ?? "Subagent run was interrupted.";
        await this.finalizeFromContext(entry, "failed", detail);
        return;
      }

      await this.finalizeFromContext(entry, "completed");
    } catch (error) {
      if (isTerminal(record.state)) return;
      if (this.isReuseEnabled() && record.sessionID) {
        const sid = record.sessionID;
        this.evictReuse(this.reuseScope(record), sid);
        await this.safeRemoveSession(sid);
      }
      const err = errorFromEvent(error) ?? "Subagent run failed.";
      this.setState(entry, "failed", { error: err, failureKind: classifyFailure(err), endedAt: Date.now() });
    } finally {
      if (timeoutTimer) clearTimeout(timeoutTimer);
      if (isTerminal(record.state)) {
        await this.afterTerminal(entry);
      }
      this.schedulePump();
    }
  }

  private async finalizeFromContext(entry: InternalRun, state: "completed" | "failed", error?: string): Promise<void> {
    if (isTerminal(entry.record.state)) return;

    let summary: string | undefined;
    if (entry.record.sessionID) {
      try {
        const context = await this.host.contextSession({ sessionID: entry.record.sessionID });
        const extracted = extractSummary(context);
        if (extracted.length > 0) summary = extracted;
        if (!entry.record.actualModel) {
          const contextModel = extractModelRef(context);
          if (contextModel) entry.record.actualModel = contextModel;
        }
      } catch {
        // Summary is best effort.
      }
    }

    const failureKind = state === "failed" ? classifyFailure(error ?? summary) : undefined;
    this.setState(entry, state, {
      ...(summary ? { summary } : {}),
      ...(error ? { error } : {}),
      ...(failureKind ? { failureKind } : {}),
      endedAt: Date.now(),
    });
  }

  private setPhase(entry: InternalRun, phase: string): void {
    if (entry.record.phase === phase) return;
    entry.record.phase = phase;
    void this.emitRunsChanged();
  }

  private pruneTerminalRuns(): void {
    const terminal = [...this.runs.entries()]
      .filter(([, entry]) => isTerminal(entry.record.state))
      .sort((a, b) => a[1].record.queuedAt - b[1].record.queuedAt);
    const excess = terminal.length - MAX_RETAINED_TERMINAL_RUNS;
    for (let i = 0; i < excess; i += 1) {
      const oldest = terminal[i];
      if (oldest) this.runs.delete(oldest[0]);
    }
  }

  private reuseScope(record: RunRecord): string {
    return `${record.parentSessionID ?? ""}::${record.agentID}`;
  }

  private modelKey(model: ModelRef | null): string {
    if (!model) return "default";
    return `${model.providerID}/${model.modelID}#${model.variant ?? ""}`;
  }

  private isReuseEnabled(): boolean {
    return this.getConfig().routing.sessionReuse === "per-agent";
  }

  private busyScope(scope: string, excludeRunID?: string): boolean {
    for (const entry of this.runs.values()) {
      if (entry.record.runID === excludeRunID) continue;
      if (entry.record.state !== "running" && !entry.cleanupPending) continue;
      if (this.reuseScope(entry.record) === scope) return true;
    }
    return false;
  }

  private evictReuse(scope: string, sessionID?: string): void {
    const existing = this.reuseSessions.get(scope);
    if (!existing) return;
    if (sessionID && existing.sessionID !== sessionID) return;
    this.reuseSessions.delete(scope);
  }

  /**
   * Refresh the live activity line (`bash: npm test`, file being edited, …)
   * for running sessions by reading their latest context. Cheap no-op when
   * nothing is running; failures are ignored (activity is best effort).
   */
  private async pollActivity(): Promise<void> {
    if (this.pollingActivity || this.disposed) return;
    const active = [...this.runs.values()].filter(
      (entry) => entry.record.state === "running" && entry.record.sessionID,
    );
    if (active.length === 0) return;
    this.pollingActivity = true;
    let changed = false;
    try {
      for (const entry of active) {
        try {
          const context = await this.host.contextSession({ sessionID: entry.record.sessionID! });
          const line = extractActivity(context);
          if (line && line !== entry.record.activity) {
            entry.record.activity = line;
            changed = true;
          }
        } catch {
          // Activity display is cosmetic; ignore sparse hosts.
        }
      }
    } finally {
      this.pollingActivity = false;
    }
    if (changed) void this.emitRunsChanged();
  }

  private startSubscription(): void {
    if (!this.host.subscribeEvents) return;
    const subscribe = this.host.subscribeEvents;
    let failures = 0;

    const loop = async (): Promise<void> => {
      while (!this.abort.signal.aborted && !this.disposed) {
        try {
          const raw = subscribe.call(this.host, {
            types: [
              "session.execution.started",
              "session.execution.succeeded",
              "session.execution.failed",
              "session.execution.interrupted",
            ],
            signal: this.abort.signal,
          });
          const stream = (await raw) as AsyncIterable<{ type: string; data?: Record<string, unknown> }>;
          for await (const event of stream) {
            if (this.abort.signal.aborted || this.disposed) return;
            failures = 0;
            await this.handleEvent(event);
          }
        } catch {
          // Fall through to reconnect handling below.
        }
        if (this.abort.signal.aborted || this.disposed) return;
        failures += 1;
        if (failures > RECONNECT_DELAYS_MS.length) {
          void this.onNotice({
            title: "Subagent event stream stopped",
            message: "Live subagent events disconnected repeatedly. Run completion still uses session waits.",
            variant: "warning",
          });
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, RECONNECT_DELAYS_MS[failures - 1]));
      }
    };

    void loop();
  }

  private async handleEvent(event: { type: string; data?: Record<string, unknown> }): Promise<void> {
    try {
      const sessionID = typeof event.data?.sessionID === "string" ? event.data.sessionID : undefined;
      if (!sessionID) return;
      const entry = this.findBySessionID(sessionID);
      if (!entry) return;

      if (event.type === "session.execution.started") {
        if (entry.record.state === "queued") {
          this.setState(entry, "running", { startedAt: Date.now() });
        }
        return;
      }

      if (event.type === "session.execution.succeeded") {
        await this.finalizeFromContext(entry, "completed");
        await this.afterTerminal(entry);
        return;
      }

      if (event.type === "session.execution.failed") {
        const message = entry.timedOut
          ? `Timed out after ${Math.round((this.getConfig().routing.runTimeoutMs ?? 0) / 1000)}s.`
          : errorFromEvent(event.data?.error) ?? "Subagent run failed.";
        await this.finalizeFromContext(entry, "failed", message);
        await this.afterTerminal(entry);
        return;
      }

      if (event.type === "session.execution.interrupted") {
        if (entry.record.state === "cancelled") {
          await this.afterTerminal(entry);
          return;
        }
        const message = entry.timedOut
          ? `Timed out after ${Math.round((this.getConfig().routing.runTimeoutMs ?? 0) / 1000)}s.`
          : "Subagent run was interrupted.";
        await this.finalizeFromContext(entry, "failed", message);
        await this.afterTerminal(entry);
      }
    } catch {
      // Ignore malformed events; never crash the plugin.
    }
  }

  private findBySessionID(sessionID: string): InternalRun | undefined {
    let queued: InternalRun | undefined;
    for (const entry of this.runs.values()) {
      if (entry.record.sessionID !== sessionID) continue;
      if (entry.record.state === "running") return entry;
      if (entry.record.state === "queued" && !queued) queued = entry;
    }
    return queued;
  }

  private setState(entry: InternalRun, state: RunState, patch: Partial<RunRecord> = {}): void {
    const record = entry.record;
    if (isTerminal(record.state)) return;

    record.state = state;
    if (patch.sessionID !== undefined) record.sessionID = patch.sessionID;
    if (patch.summary !== undefined) record.summary = patch.summary;
    if (patch.error !== undefined) record.error = patch.error;
    if (patch.failureKind !== undefined) record.failureKind = patch.failureKind;
    if (patch.startedAt !== undefined) record.startedAt = patch.startedAt;
    if (patch.endedAt !== undefined) record.endedAt = patch.endedAt;

    if (isTerminal(state)) {
      this.removeFromQueue(record.runID);
      this.pruneTerminalRuns();
      if (state === "failed") {
        void this.onNotice({
          title: "Subagent run failed",
          message: `${record.agentName}: ${record.error ?? "Unknown error."}`,
          variant: "error",
        });
      }
    }

    void this.emitRunsChanged();
  }

  private async afterTerminal(entry: InternalRun): Promise<void> {
    if (!isTerminal(entry.record.state)) return;
    try {
      if (entry.cleaned) return;
      entry.cleaned = true;
      const config = this.getConfig();
      const reuseEnabled = config.routing.sessionReuse === "per-agent" && !entry.dedicatedSession;
      if (entry.dedicatedSession) {
        if (!config.routing.keepSessions && entry.record.sessionID) {
          await this.safeRemoveSession(entry.record.sessionID);
        }
        return;
      }
      if (reuseEnabled) {
        // Keep only the active reuse target; remove orphaned/dirty sessions.
        const sid = entry.record.sessionID;
        if (sid) {
          const mapped = this.reuseSessions.get(this.reuseScope(entry.record));
          if (!mapped || mapped.sessionID !== sid) {
            await this.safeRemoveSession(sid);
          }
        }
        return;
      }
      if (!config.routing.keepSessions && entry.record.sessionID) {
        await this.safeRemoveSession(entry.record.sessionID);
      }
    } finally {
      entry.cleanupPending = false;
      if (this.shouldRetry(entry)) {
        this.scheduleRetry(entry);
      } else {
        entry.resolveSettled();
      }
    }
  }

  private shouldRetry(entry: InternalRun): boolean {
    if (this.disposed) return false;
    const record = entry.record;
    if (record.state !== "failed") return false;
    if (entry.attempt >= MAX_ATTEMPTS) return false;
    if (!this.getConfig().routing.retryTransient) return false;
    return record.failureKind === "rate_limit" || record.failureKind === "model_unavailable";
  }

  private scheduleRetry(entry: InternalRun): void {
    const previous = entry.record;
    previous.phase = "retrying after transient failure";
    void this.emitRunsChanged();

    const retryRunID = `run_${Date.now().toString(36)}_${++this.counter}`;
    const record: RunRecord = {
      runID: retryRunID,
      ...(previous.groupID ? { groupID: previous.groupID } : {}),
      agentID: previous.agentID,
      agentName: previous.agentName,
      model: previous.model ? { ...previous.model } : null,
      task: previous.task,
      state: "queued",
      phase: "waiting for a slot",
      attempt: entry.attempt + 1,
      retryOf: previous.runID,
      ...(previous.parentSessionID ? { parentSessionID: previous.parentSessionID } : {}),
      queuedAt: Date.now(),
    };
    const retryEntry: InternalRun = {
      record,
      agent: entry.agent,
      settlePromise: entry.settlePromise,
      resolveSettled: entry.resolveSettled,
      cleaned: false,
      dedicatedSession: entry.dedicatedSession,
      cleanupPending: false,
      attempt: entry.attempt + 1,
      timedOut: false,
    };

    const timer = setTimeout(() => {
      this.retryTimers.delete(timer);
      if (this.disposed) {
        entry.resolveSettled();
        return;
      }
      this.runs.set(retryRunID, retryEntry);
      this.queue.push(retryRunID);
      void this.emitRunsChanged();
      this.schedulePump();
    }, RETRY_DELAY_MS);
    this.retryTimers.add(timer);
  }

  private async safeRemoveSession(sessionID: string): Promise<void> {
    try {
      await this.host.removeSession({ sessionID });
    } catch {
      // Best effort cleanup.
    }
  }

  private removeFromQueue(runID: string): void {
    const index = this.queue.indexOf(runID);
    if (index >= 0) this.queue.splice(index, 1);
  }

  private async emitRunsChanged(): Promise<void> {
    try {
      await this.onRunsChanged(this.list());
    } catch {
      // Never let notification failures affect run execution.
    }
  }
}
