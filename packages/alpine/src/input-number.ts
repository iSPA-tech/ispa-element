import { isImeKey, isTouched } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

type Value = number | string | null

export type InputNumberOptions = {
  value?: Value
  /** Lower limit; null or missing means none. */
  min?: number | null
  /** Upper limit; null or missing means none. */
  max?: number | null
  step?: number | string
  /** Number of decimals kept. Without it, the decimals of `step` bound a stepped value and typed text is kept as typed. */
  precision?: number | null
  /** Arrow keys step the value. Default true. */
  keyboard?: boolean
}

const decimals = (n: number | string) => {
  const text = String(n)
  if (/e-/i.test(text)) return Number(text.split(/e-/i)[1]) + (text.split(/e-/i)[0]!.split('.')[1]?.length ?? 0)
  return text.split('.')[1]?.length ?? 0
}
const toNumber = (value: Value | undefined): number | null => {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : null
}
/** Move the decimal point through the text of the number, which may already have an exponent (1e-7). */
const shift = (n: number, by: number) => {
  const [digits, exponent = '0'] = String(n).split('e')
  return Number(`${digits}e${Number(exponent) + by}`)
}
/** Round to `places` decimals without the binary noise of 0.1 + 0.2. */
const round = (n: number, places: number) => shift(Math.round(shift(n, places)), -places)

/**
 * `x-data="ispaInputNumber({ value, min, max, step, precision, keyboard })"` around a text `input[role="spinbutton"]`
 * and optional `[data-part="up"]` and `[data-part="down"]` buttons inside a hidden `[data-part="controls"]`.
 * Mirrors `i-input-number` without its formatter and parser: arrow keys step by `step` (Shift: ten steps), typing is
 * reported while the number is in range, and leaving the field clamps and rounds it. Without Alpine the field is
 * still a text field that posts its text. Bind the value with `x-modelable="value"`; `change` carries the number (or
 * null) in `detail`, `step` carries `{ value, offset, type }`.
 */
export function ispaInputNumber(options: InputNumberOptions = {}) {
  const min = options.min ?? -Infinity
  const max = options.max ?? Infinity
  const stepSize = Number(options.step) || 1
  const precision = options.precision ?? null
  const keyboard = options.keyboard !== false

  // DOM nodes live in plain variables: Alpine makes component state reactive, and a proxied node breaks native calls.
  let input: HTMLInputElement | null = null
  let up: HTMLButtonElement | null = null
  let down: HTMLButtonElement | null = null
  let focused = false
  let stopListening: (() => void) | null = null

  const clamp = (n: number) => Math.min(max, Math.max(min, n))
  const fix = (n: number) => (precision === null ? n : round(n, precision))
  /** The text of a number: fixed decimals with `precision`, otherwise the shortest form. Always a dot. */
  const plain = (n: number | null) => (n === null ? '' : precision === null ? String(n) : n.toFixed(precision))
  /** The number in a text. A lone minus sign or a trailing dot is not a number yet. */
  const parse = (text: string): number | null => {
    const cleaned = text.trim()
    if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') return null
    const n = Number(cleaned)
    return Number.isFinite(n) ? n : null
  }

  type Ctx = Magics & { value: number | null; set(next: number | null): void; refresh(): void; repaint(): void; read(): void; typed(text: string): void; settle(): void; stepBy(direction: 1 | -1, factor?: number): void }

  return {
    value: toNumber(options.value),

    init(this: Ctx) {
      const root = this.$el
      input = root.querySelector<HTMLInputElement>('input[role="spinbutton"]') ?? root.querySelector<HTMLInputElement>('input')
      up = root.querySelector<HTMLButtonElement>('[data-part="up"]')
      down = root.querySelector<HTMLButtonElement>('[data-part="down"]')
      const controls = root.querySelector<HTMLElement>('[data-part="controls"]')
      // The steppers do nothing without Alpine, so the server markup hides them.
      if (controls) controls.hidden = false
      // The stepper look keeps the room of its buttons and shows them now.
      up?.removeAttribute('data-pending')
      down?.removeAttribute('data-pending')
      if (!input) return

      const field = input
      // The person may be faster than the scripts, and then no `focus` comes.
      focused = document.activeElement === field
      // Until the next key the text is ahead of the value that `x-model` brings.
      let early = focused && isTouched(field)
      const onInput = () => {
        early = false
        this.typed(field.value)
      }
      const onKeydown = (event: KeyboardEvent) => {
        if (event.key === 'Enter' && !isImeKey(event)) return this.settle()
        if (!keyboard || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
        event.preventDefault()
        this.stepBy(event.key === 'ArrowUp' ? 1 : -1, event.shiftKey ? 10 : 1)
      }
      // The native `change` of the text stays here: the root's `change` carries the number.
      const onNativeChange = (event: Event) => event.stopPropagation()
      const onFocus = () => {
        focused = true
      }
      const onBlur = () => {
        focused = early = false
        this.settle()
      }
      const onClickUp = () => this.stepBy(1)
      const onClickDown = () => this.stepBy(-1)
      // The buttons are for the pointer: pressing one must not take the focus out of the field.
      const keepFocus = (event: Event) => event.preventDefault()

      field.addEventListener('input', onInput)
      field.addEventListener('keydown', onKeydown)
      field.addEventListener('focus', onFocus)
      field.addEventListener('blur', onBlur)
      field.addEventListener('change', onNativeChange)
      up?.addEventListener('click', onClickUp)
      down?.addEventListener('click', onClickDown)
      up?.addEventListener('mousedown', keepFocus)
      down?.addEventListener('mousedown', keepFocus)
      stopListening = () => {
        field.removeEventListener('input', onInput)
        field.removeEventListener('keydown', onKeydown)
        field.removeEventListener('focus', onFocus)
        field.removeEventListener('blur', onBlur)
        field.removeEventListener('change', onNativeChange)
        up?.removeEventListener('click', onClickUp)
        down?.removeEventListener('click', onClickDown)
        up?.removeEventListener('mousedown', keepFocus)
        down?.removeEventListener('mousedown', keepFocus)
      }

      // A value that the page changes from outside (x-model) shows in the field. While a person types, the text stays
      // when it already says the new value (this also runs for the value typed here).
      this.$watch('value', () => {
        const typed = parse(field.value)
        if (early || (focused && (typed === null ? null : fix(typed)) === toNumber(this.value))) return this.refresh()
        this.repaint()
      })
      this.refresh()
    },

    /** Write the value to the field and the markup. */
    repaint(this: Ctx) {
      const text = plain(toNumber(this.value))
      if (input && input.value !== text) input.value = text
      this.refresh()
    },

    /** Take the number over that is in the field. The text is settled when the person leaves it, as after typing. */
    read(this: Ctx) {
      if (!input) return
      const typed = parse(input.value)
      if (input.value.trim() === '') this.value = null
      else if (typed === null) return focused ? undefined : this.repaint()
      else if (!focused || (typed >= min && typed <= max)) this.value = fix(clamp(typed))
      if (focused) this.refresh()
      else this.repaint()
    },

    /** Write the state to the markup: the announced value, and the buttons at the limits. */
    refresh(this: Ctx) {
      if (!input) return
      if (this.value === null) input.removeAttribute('aria-valuenow')
      else input.setAttribute('aria-valuenow', String(this.value))
      if (up) up.disabled = this.value !== null && this.value >= max
      if (down) down.disabled = this.value !== null && this.value <= min
    },

    set(this: Ctx, next: number | null) {
      if (next === this.value) return
      this.value = next
      this.refresh()
      this.$dispatch('change', next)
    },

    // Typing: the text stays as typed; every text that is a number in range is reported at once.
    typed(this: Ctx, text: string) {
      if (text.trim() === '') return this.set(null)
      const n = parse(text)
      if (n === null) return
      // Out of range while typing ("1" on the way to "15" with min 10) is settled on blur, not on each key.
      if (n < min || n > max) return
      this.set(fix(n))
    },

    /** Leaving the field settles it: clamp and round. An unreadable text goes back to the last number. */
    settle(this: Ctx) {
      if (!input) return
      const empty = input.value.trim() === ''
      const typed = empty ? null : parse(input.value)
      const next = empty ? null : typed === null ? this.value : fix(clamp(typed))
      this.set(next)
      input.value = plain(next)
    },

    /** One step up or down. */
    stepBy(this: Ctx, direction: 1 | -1, factor = 1) {
      if (!input || input.disabled || input.readOnly) return
      const places = precision ?? Math.max(decimals(stepSize), this.value === null ? 0 : decimals(this.value))
      // From empty: the first step lands on the minimum when there is one, else one step from zero.
      const from = this.value ?? (Number.isFinite(min) ? min - direction * stepSize * factor : 0)
      const next = fix(clamp(round(from + direction * stepSize * factor, places)))
      this.set(next)
      input.value = plain(next)
      this.$dispatch('step', { value: next, offset: stepSize * factor, type: direction === 1 ? 'up' : 'down' })
    },

    destroy() {
      stopListening?.()
      stopListening = null
    },
  }
}
