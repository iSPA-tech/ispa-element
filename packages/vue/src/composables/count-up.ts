import { countUp, readDuration, type CountUpHandle } from '@ispa-tech/element-core'
import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

export type UseCountUpOptions = {
  /** The target number; `null` means there is no number to show. */
  value: () => number | null
  /** Element whose computed style supplies the duration token. No animation runs before it is mounted. */
  el: { readonly value: HTMLElement | null }
  /** Duration token name: `base` reads `--transition-duration-base`. */
  duration: () => string
  /** Return false to switch counting off; the number then follows `value` at once. */
  enabled?: () => boolean
  /** Upper limit for the decimals kept on intermediate steps. */
  maxDecimals?: () => number
  /**
   * The expressive layer's intro: while this reads true the number waits at zero until it is first seen in the
   * viewport, then counts up to `value` once. Without IntersectionObserver the number just stays at its value.
   */
  intro?: () => boolean
}

/** Length of the intro count, in ms. */
const INTRO_MS = 600

const decimals = (n: number) => {
  const s = String(n)
  const dot = s.indexOf('.')
  return dot < 0 || s.includes('e') ? 0 : s.length - dot - 1
}

/**
 * Number that trails `value` with a count-up. Shared by i-count and i-stat-tile.
 * - Never animates on first render, nor when either side of the change is `null`.
 * - A change during an animation retargets it from the number on screen.
 * - Steps keep the decimals of the old and new values, so an integer never shows decimals on the way.
 * - Under reduced motion the duration reads as 0 and the target is delivered synchronously.
 */
export function useCountUp(opts: UseCountUpOptions): { shown: Ref<number | null>; animating: Ref<boolean>; stop(): void } {
  const shown = ref<number | null>(opts.value())
  const animating = ref(false)
  let run: CountUpHandle | null = null
  let target = 0
  let scale = 1

  let viewer: IntersectionObserver | null = null
  let introDone = false

  function stop() {
    viewer?.disconnect()
    viewer = null
    run?.cancel()
    run = null
    animating.value = false
    shown.value = opts.value()
  }

  function onFrame(v: number) {
    shown.value = v === target ? target : Math.round(v * scale) / scale
    animating.value = v !== target
  }

  function begin() {
    const el = opts.el.value
    const to = opts.value()
    if (introDone || to == null || !el || opts.enabled?.() === false || typeof IntersectionObserver !== 'function') return
    introDone = true
    scale = 10 ** Math.min(opts.maxDecimals?.() ?? Infinity, decimals(to))
    shown.value = 0
    animating.value = true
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
  }
  if (opts.intro) watch(opts.intro, (on) => on && begin())

  watch(opts.value, (next, prev) => {
    if (viewer) return stop()
    const el = opts.el.value
    if (opts.enabled?.() === false || next == null || prev == null || !el) return stop()
    scale = 10 ** Math.min(opts.maxDecimals?.() ?? Infinity, Math.max(decimals(prev), decimals(next)))
    target = next
    if (run && animating.value) return run.retarget(next)
    const duration = readDuration(el, `transition-duration-${opts.duration()}`)
    animating.value = true
    run = countUp({ from: shown.value ?? prev, to: next, duration, onFrame })
  })
  onBeforeUnmount(() => run?.cancel())

  return { shown, animating, stop }
}
