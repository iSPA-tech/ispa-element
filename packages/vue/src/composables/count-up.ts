import { createCounter } from '@ispa-tech/element-core'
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

/** Number that trails `value` with a count-up, by the rules of `createCounter`. Shared by i-count and i-stat-tile. */
export function useCountUp(opts: UseCountUpOptions): { shown: Ref<number | null>; animating: Ref<boolean>; stop(): void } {
  const shown = ref<number | null>(opts.value())
  const animating = ref(false)
  const counter = createCounter({
    value: opts.value,
    element: () => opts.el.value,
    duration: opts.duration,
    enabled: opts.enabled,
    maxDecimals: opts.maxDecimals,
    onChange: (next, moving) => {
      shown.value = next
      animating.value = moving
    },
  })
  if (opts.intro) watch(opts.intro, (on) => on && counter.intro())
  watch(opts.value, (next, previous) => counter.change(next, previous))
  onBeforeUnmount(() => counter.stop())
  return { shown, animating, stop: () => counter.stop() }
}
