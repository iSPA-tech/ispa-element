export type CountUpOptions = {
  from: number
  to: number
  /** Milliseconds. 0 (or less) calls `onFrame(to)` synchronously. */
  duration: number
  /** Called once per animation frame with the current value; the last call always receives the target. */
  onFrame: (value: number) => void
  /** Maps linear progress 0..1 to eased progress. The result is clamped to 0..1, so no ease can overshoot. */
  ease?: (t: number) => number
}

export type CountUpHandle = {
  /** Stop without calling `onFrame` again. */
  cancel(): void
  /** Animate from the value on screen to a new target over the full duration. */
  retarget(to: number): void
}

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3
const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/**
 * Animate a number from `from` to `to` with requestAnimationFrame.
 * Where requestAnimationFrame is missing (server rendering) the target is delivered at once.
 */
export function countUp(opts: CountUpOptions): CountUpHandle {
  const { duration, onFrame, ease = easeOutCubic } = opts
  let from = opts.from
  let to = opts.to
  let current = from
  let start: number | null = null
  let frame: number | null = null

  const cancel = () => {
    if (frame !== null) cancelAnimationFrame(frame)
    frame = null
  }
  const finish = () => {
    cancel()
    current = to
    onFrame(to)
  }
  const tick = (now: number) => {
    frame = null
    start ??= now
    const t = clamp01((now - start) / duration)
    if (t >= 1) return finish()
    current = from + (to - from) * clamp01(ease(t))
    onFrame(current)
    frame = requestAnimationFrame(tick)
  }
  const run = () => {
    if (!(duration > 0) || typeof globalThis.requestAnimationFrame !== 'function') return finish()
    // The clock restarts on the next frame; a frame that is already scheduled is reused.
    start = null
    frame ??= requestAnimationFrame(tick)
  }

  run()
  return {
    cancel,
    retarget(next) {
      from = current
      to = next
      run()
    },
  }
}

/**
 * Split a formatted number into characters. Digits carry their value so each can be an odometer column;
 * separators, signs and currency marks have `digit: null` and stay still.
 */
export function odometerDigits(formatted: string): Array<{ char: string; digit: number | null }> {
  return Array.from(formatted, (char) => ({ char, digit: char >= '0' && char <= '9' ? Number(char) : null }))
}
