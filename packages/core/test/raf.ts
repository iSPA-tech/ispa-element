import { vi } from 'vitest'

/**
 * Deterministic requestAnimationFrame: callbacks run only when the test calls `step`.
 * `step(ms)` moves the clock forward and runs the frame that was scheduled, once.
 */
export function mockRaf() {
  let now = 0
  let nextId = 1
  let queue = new Map<number, FrameRequestCallback>()
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    queue.set(nextId, cb)
    return nextId++
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    queue.delete(id)
  })
  return {
    /** Number of frames waiting to run. */
    get pending() {
      return queue.size
    },
    step(ms: number) {
      now += ms
      const frame = queue
      queue = new Map()
      for (const cb of frame.values()) cb(now)
    },
  }
}
