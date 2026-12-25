import { readDuration } from './motion.ts'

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

export type CounterOptions = {
  /** The target number; `null` means there is no number to show. */
  value: () => number | null
  /** Element whose computed style supplies the duration token. No animation runs before it is there. */
  element: () => Element | null
  /** Duration token name: `base` reads `--transition-duration-base`. */
  duration: () => string
  /** Return false to switch counting off; the number then follows `value` at once. */
  enabled?: () => boolean
  /** Upper limit for the decimals kept on intermediate steps. */
  maxDecimals?: () => number
  /** The number to draw, and whether it is still on its way. */
  onChange: (shown: number | null, animating: boolean) => void
}

export type Counter = {
  /** Call when the target differs from the last one. */
  change(next: number | null, previous: number | null): void
  /** The expressive layer's intro: wait at zero until first seen in the viewport, then count up to the value, once. */
  intro(): void
  /** Show the target at once. */
  stop(): void
}

/** Length of the intro count, in ms. */
const INTRO_MS = 600

const decimals = (n: number) => {
  const s = String(n)
  const dot = s.indexOf('.')
  return dot < 0 || s.includes('e') ? 0 : s.length - dot - 1
}

/**
 * Number that trails a value with a count-up.
 * - Never animates on first render, nor when either side of the change is `null`.
 * - A change during an animation retargets it from the number on screen.
 * - Steps keep the decimals of the old and new values, so an integer never shows decimals on the way.
 * - Under reduced motion the duration reads as 0 and the target is delivered synchronously.
 */
export function createCounter(opts: CounterOptions): Counter {
  let shown = opts.value()
  let animating = false
  let run: CountUpHandle | null = null
  let target = 0
  let scale = 1
  let viewer: IntersectionObserver | null = null
  let introDone = false

  const emit = (next: number | null, moving: boolean) => {
    shown = next
    animating = moving
    opts.onChange(next, moving)
  }
  const onFrame = (v: number) => emit(v === target ? target : Math.round(v * scale) / scale, v !== target)
  const scaleFor = (...values: number[]) => 10 ** Math.min(opts.maxDecimals?.() ?? Infinity, Math.max(...values.map(decimals)))

  function stop() {
    // An intro that was still waiting may be asked for again.
    if (viewer) introDone = false
    viewer?.disconnect()
    viewer = null
    run?.cancel()
    run = null
    emit(opts.value(), false)
  }

  return {
    stop,
    intro() {
      const el = opts.element()
      const to = opts.value()
      if (introDone || to == null || !el || opts.enabled?.() === false || typeof IntersectionObserver !== 'function') return
      introDone = true
      scale = scaleFor(to)
      emit(0, true)
      viewer = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        viewer?.disconnect()
        viewer = null
        const end = opts.value()
        if (end == null) return stop()
        target = end
        run = countUp({ from: 0, to: end, duration: INTRO_MS, onFrame })
      })
      viewer.observe(el)
    },
    change(next, previous) {
      // A value that changes while the intro waits takes its place.
      if (viewer) {
        stop()
        introDone = true
        return
      }
      const el = opts.element()
      if (opts.enabled?.() === false || next == null || previous == null || !el) return stop()
      scale = scaleFor(previous, next)
      target = next
      if (run && animating) return run.retarget(next)
      const duration = readDuration(el, `transition-duration-${opts.duration()}`)
      const from = shown ?? previous
      emit(from, true)
      run = countUp({ from, to: next, duration, onFrame })
    },
  }
}
