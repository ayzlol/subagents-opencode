import type { RunnerHost } from "./core/runner.js"

type AnyClient = any

function unwrap<T>(res: any): T | undefined {
  if (!res) return undefined
  if (res.data !== undefined) return res.data as T
  if (res.error) return undefined
  return res as T
}

export function createV1Host(client: AnyClient, directory: string): RunnerHost {
  const session2 = client.session
  const session3 = client.experimental?.session ?? client.session

  return {
    async subscribeEvents(opts) {
      // V1 SDK: client.event.subscribe() or client.global.event() - best effort
      const sub =
        client.event?.subscribe?.({ directory }) ??
        client.global?.event?.() ??
        client.event?.list?.({ directory })
      if (!sub) throw new Error("No event subscription API")
      const stream = typeof sub.then === "function" ? await sub : sub
      const src = stream?.stream ?? stream
      if (!src || typeof src[Symbol.asyncIterator] !== "function") throw new Error("Event stream not async iterable")
      async function* filtered() {
        for await (const ev of src as AsyncIterable<any>) {
          if (opts.signal.aborted) return
          const type = ev?.type ?? ev?.payload?.type
          const data = ev?.properties ?? ev?.data ?? ev?.payload?.properties ?? ev?.payload
          if (opts.types.includes(type)) yield { type, data }
        }
      }
      return filtered()
    },
    async createSession(input) {
      const res = await session2.create({
        directory,
        ...(input.parentID ? { parentID: input.parentID } : {}),
        ...(input.title ? { title: input.title } : {}),
        ...(input.agent ? { agent: input.agent } : {}),
        ...(input.model ? { model: input.model } : {}),
      })
      const data = unwrap<any>(res)
      const id = data?.id ?? data?.info?.id
      if (!id) throw new Error("Failed to create session")
      return { id }
    },
    async getSession(input) {
      const res = await session2.get({ sessionID: input.sessionID, directory })
      const data = unwrap<any>(res)
      const info = data?.info ?? data
      return info ? { outcome: info.outcome ?? info.status?.outcome } : undefined
    },
    async promptSession(input) {
      await session2.prompt({
        sessionID: input.sessionID,
        directory,
        parts: [{ type: "text", text: input.text }],
      })
    },
    async waitSession(input) {
      if (session3?.wait) {
        await session3.wait({ sessionID: input.sessionID, directory })
        return
      }
      // Fallback: poll
      for (let i = 0; i < 600; i++) {
        const res = await session2.get({ sessionID: input.sessionID, directory }).catch(() => undefined)
        const data = unwrap<any>(res)
        const info = data?.info ?? data
        const outcome = info?.outcome
        if (outcome === "completed" || outcome === "failed" || outcome === "interrupted") return
        await new Promise((r) => setTimeout(r, 1000))
      }
    },
    async contextSession(input) {
      if (session3?.context) {
        const res = await session3.context({ sessionID: input.sessionID, directory })
        return unwrap<any>(res) ?? res
      }
      if (session2.messages) {
        const res = await session2.messages({ sessionID: input.sessionID, directory })
        return unwrap<any>(res) ?? res
      }
      return undefined
    },
    async interruptSession(input) {
      if (session3?.interrupt) {
        await session3.interrupt({ sessionID: input.sessionID, directory }).catch(() => undefined)
        return
      }
      if (session2.abort) {
        await session2.abort({ sessionID: input.sessionID, directory }).catch(() => undefined)
      }
    },
    async removeSession(input) {
      await session2.delete({ sessionID: input.sessionID, directory }).catch(() => undefined)
    },
  }
}
