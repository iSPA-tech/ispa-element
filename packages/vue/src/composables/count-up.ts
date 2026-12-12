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
}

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

  function stop() {
    run?.cancel()
    run = null
    animating.value = false
    shown.value = opts.value()
  }

  function onFrame(v: number) {
    shown.value = v === target ? target : Math.round(v * scale) / scale
    animating.value = v !== target
  }

  watch(opts.value, (next, prev) => {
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
