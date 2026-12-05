import fs from "node:fs/promises"
import path from "node:path"
import { watch, type FSWatcher } from "node:fs"
import type { SubagentsConfig, RunRecord } from "./config/types.js"

export interface BridgeState {
  config: SubagentsConfig
  configExists: boolean
  configError?: string
  runs: RunRecord[]
}

export class V1Bridge {
  private dir: string
  private stateFile: string
  private cmdFile: string
  private watcher: FSWatcher | null = null
  private onCommand: (cmd: any) => Promise<any>

  constructor(directory: string, onCommand: (cmd: any) => Promise<any>) {
    this.dir = path.join(directory, ".opencode")
    this.stateFile = path.join(this.dir, "subagents.state.json")
    this.cmdFile = path.join(this.dir, "subagents.cmd.json")
    this.onCommand = onCommand
  }

  async start() {
    await fs.mkdir(this.dir, { recursive: true })
    try {
      this.watcher = watch(this.dir, (_ev, name) => {
        if (name === "subagents.cmd.json") void this.drain()
      })
    } catch {}
  }

  async writeState(state: BridgeState) {
    await fs.mkdir(this.dir, { recursive: true })
    const tmp = this.stateFile + ".tmp." + process.pid
    await fs.writeFile(tmp, JSON.stringify(state), "utf8")
    await fs.rename(tmp, this.stateFile)
  }

  async readState(): Promise<BridgeState | null> {
    try { return JSON.parse(await fs.readFile(this.stateFile, "utf8")) } catch { return null }
  }

  private async drain() {
    let raw: string
    try { raw = await fs.readFile(this.cmdFile, "utf8") } catch { return }
    try { await fs.unlink(this.cmdFile) } catch {}
    let cmd: any
    try { cmd = JSON.parse(raw) } catch { return }
    const result = await this.onCommand(cmd).catch((e) => ({ ok: false, error: String(e?.message ?? e) }))
    const resFile = this.cmdFile.replace(".cmd.json", ".res.json")
    const tmp = resFile + ".tmp." + process.pid
    await fs.writeFile(tmp, JSON.stringify({ id: cmd?.id, result }), "utf8")
    await fs.rename(tmp, resFile)
  }

  async close() { try { this.watcher?.close() } catch {}; this.watcher = null }
}

export async function sendBridgeCommand(directory: string, cmd: any, timeoutMs = 10000): Promise<any> {
  const dir = path.join(directory, ".opencode")
  const cmdFile = path.join(dir, "subagents.cmd.json")
  const resFile = path.join(dir, "subagents.res.json")
  await fs.mkdir(dir, { recursive: true })
  try { await fs.unlink(resFile) } catch {}
  const tmp = cmdFile + ".tmp." + process.pid
  await fs.writeFile(tmp, JSON.stringify(cmd), "utf8")
  await fs.rename(tmp, cmdFile)
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const raw = await fs.readFile(resFile, "utf8")
      const parsed = JSON.parse(raw)
      if (parsed?.id === cmd.id) { try { await fs.unlink(resFile) } catch {}; return parsed.result }
    } catch {}
    await new Promise((r) => setTimeout(r, 150))
  }
  return { ok: false, error: "Bridge command timed out." }
}
