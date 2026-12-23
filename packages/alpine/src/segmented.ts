import { measureIndicator, moveIndicator, observeIndicator, rovingKeys, type IndicatorBox, type IndicatorMeasure } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

type Value = string | number

export type SegmentedOptions = {
  /** The chosen value, or null when nothing is chosen. */
  value?: Value | null
  /** The value of each option, in the order of the `[role="radio"]` buttons. Default: each button's `data-value`. */
  values?: Value[]
}

/**
 * `x-data="ispaSegmented({ value, values })"` on a `[role="radiogroup"]` whose options are `[role="radio"]`
 * buttons, with an optional `[data-part="indicator"]`. Mirrors `i-segmented`: one tab stop, arrow keys, Home and
 * End move the selection and skip disabled options (`aria-disabled="true"`), and the indicator slides to the
 * chosen option. Bind the value with `x-modelable="value"` on the same element; a `change` event carries the new
 * value in `detail`.
 */
export function ispaSegmented(options: SegmentedOptions = {}) {
  // DOM nodes and observers live in plain variables: Alpine makes component state reactive, and a proxied node
  // or observer breaks native method calls.
  let track: HTMLElement | null = null
  let indicator: HTMLElement | null = null
  let stopObserving: (() => void) | null = null
  let stopListening: (() => void) | null = null
  let frame = 0
  // Where the indicator was last put: the start of the next move.
  let last: IndicatorBox | null = null
  let values: Value[] = []

  const radios = () => Array.from(track?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])
  // Values compare as text (a value from markup or the address bar is a string); the events carry the option's own value.
  const indexOfValue = (value: Value | null | undefined) => (value === null || value === undefined ? -1 : values.findIndex((v) => String(v) === String(value)))
  const disabled = (index: number) => radios()[index]?.getAttribute('aria-disabled') === 'true'

  function apply(measure: IndicatorMeasure | null) {
    if (!indicator) return
    indicator.hidden = !measure
    if (!measure) {
      last = null
      return
    }
    // Translate and scale only: the width changes at once and the scale plays the change (expressive layer rule).
    const next = { offset: measure.x, size: measure.width }
    moveIndicator(indicator, last, next, { offset: '--x', size: '--w', scale: '--sx' })
    last = next
  }

  return {
    value: options.value ?? null,

    init(this: Magics & { value: Value | null; sync(): void; select(index: number, focus?: boolean): void }) {
      track = this.$el
      indicator = track.querySelector<HTMLElement>('[data-part="indicator"]')
      values = options.values ?? radios().map((radio) => radio.dataset.value ?? '')

      const indexOf = (event: Event) => radios().findIndex((radio) => radio.contains(event.target as Node))
      const onClick = (event: Event) => {
        const index = indexOf(event)
        if (index >= 0) this.select(index)
      }
      const onKeydown = (event: KeyboardEvent) => {
        const index = indexOf(event)
        const count = values.length
        if (index < 0) return
        let next = rovingKeys(event, index, count)
        if (next === null) return
        event.preventDefault()
        // Disabled options are skipped in the direction of travel; Home looks forward and End looks back.
        const step = ['ArrowRight', 'ArrowDown', 'Home'].includes(event.key) ? 1 : -1
        for (let tries = 0; tries < count && disabled(next); tries++) next = (next + step + count) % count
        this.select(next, true)
      }
      track.addEventListener('click', onClick)
      track.addEventListener('keydown', onKeydown)
      const el = track
      stopListening = () => {
        el.removeEventListener('click', onClick)
        el.removeEventListener('keydown', onKeydown)
      }

      this.sync()
      // The observer tells us when to measure; sync() does the measuring, because it also knows the scroll offset.
      stopObserving = observeIndicator(track, () => radios()[indexOfValue(this.value)] ?? null, () => this.sync())
      // The first placement has no transition; later moves do.
      if (typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(() => indicator?.setAttribute('data-ready', ''))
      this.$watch('value', () => this.sync())
    },

    /** Write the state to the markup: checked option, tab stop, indicator. */
    sync(this: { value: Value | null }) {
      if (!track) return
      const list = radios()
      const selected = indexOfValue(this.value)
      // One tab stop: the chosen option, or the first enabled one when nothing is chosen.
      const tabStop = selected >= 0 ? selected : list.findIndex((_, index) => !disabled(index))
      list.forEach((radio, index) => {
        radio.setAttribute('aria-checked', index === selected ? 'true' : 'false')
        radio.setAttribute('tabindex', index === tabStop ? '0' : '-1')
      })
      const active = list[selected]
      if (!active) return apply(null)
      // The indicator scrolls with the options, so the group's own sideways scroll is added back.
      const measure = measureIndicator(track, active)
      apply({ x: measure.x + track.scrollLeft, width: measure.width })
    },

    select(this: Magics & { value: Value | null; sync(): void }, index: number, focus = false) {
      const next = values[index]
      if (next === undefined || disabled(index)) return
      if (index !== indexOfValue(this.value)) {
        this.value = next
        this.sync()
        this.$dispatch('change', next)
      }
      if (focus) radios()[index]?.focus()
    },

    destroy() {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
      stopObserving?.()
      stopListening?.()
      stopObserving = stopListening = null
      track = indicator = null
    },
  }
}
