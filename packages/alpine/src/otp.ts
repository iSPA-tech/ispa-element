import { activeCell, onRestored, sanitizeOtp } from '@ispa-tech/element-core'
import { onFormReset } from './form-reset.ts'

export type OtpOptions = {
  length?: number
  /** `numeric` or `alphanumeric`. */
  kind?: string
  /** Show a dot in each box; the field keeps the real code. */
  masked?: boolean
}

/**
 * `x-data="ispaOtp({ length, kind, masked })"` on the root of an `<x-ispa::otp-input>`: one real
 * `<input>` over decorative `[data-part="cell"]` boxes. The input calls `onInput($event)`, `onPaste($event)`,
 * `onFocus()` and `onBlur()`. Whatever arrives (typing, a paste, an autofill) is cleaned (spaces and dashes dropped,
 * letters upper-cased in alphanumeric mode, cut to `length`), written back to the input and drawn in the boxes; the
 * box that takes the next character gets `data-active="true"` while the input has focus. Raises `ispa-otp-complete`
 * (`detail: { value }`) once per finished code: again only after the value was edited and finished again.
 * A page that clears the field itself dispatches `input` on it, so the boxes and the next completion follow.
 */
export function ispaOtp(options: OtpOptions = {}) {
  const length = Number.isFinite(options.length) ? Math.max(0, Math.floor(options.length as number)) : 6
  const kind = options.kind === 'alphanumeric' ? 'alphanumeric' : 'numeric'
  let root: HTMLElement | null = null
  let input: HTMLInputElement | null = null
  let cells: HTMLElement[] = []
  let value = ''
  let completed: string | null = null
  let focused = false
  let stops: Array<() => void> = []

  const clean = (raw: string) => sanitizeOtp(raw, length, kind)
  function draw() {
    cells.forEach((cell, index) => {
      const char = value[index] ?? ''
      cell.textContent = char && options.masked ? '•' : char
      if (focused && index === activeCell(value, length)) cell.dataset.active = 'true'
      else delete cell.dataset.active
    })
  }
  function commit(raw: string) {
    const next = clean(raw)
    if (input && input.value !== next) input.value = next
    value = next
    if (length > 0 && next.length === length) {
      if (completed !== next) {
        completed = next
        root?.dispatchEvent(new CustomEvent('ispa-otp-complete', { detail: { value: next }, bubbles: true }))
      }
    } else completed = null
    draw()
    if (input && document.activeElement === input) input.setSelectionRange(next.length, next.length)
  }

  return {
    init(this: { $el: HTMLElement }) {
      root = this.$el
      input = root.querySelector('input')
      cells = [...root.querySelectorAll<HTMLElement>('[data-part="cell"]')]
      const read = () => {
        value = clean(input?.value ?? '')
        if (input && input.value !== value) input.value = value
        completed = length > 0 && value.length === length ? value : null
        draw()
      }
      read()
      stops = [onFormReset(root, read), onRestored(root, read)]
    },
    destroy() {
      for (const stop of stops) stop()
    },
    onInput(event: Event) {
      commit((event.target as HTMLInputElement).value)
    },
    // The browser cuts a paste to `maxlength` before it can be cleaned, so a paste is read whole here.
    onPaste(event: ClipboardEvent) {
      event.preventDefault()
      commit(event.clipboardData?.getData('text') ?? '')
    },
    onFocus() {
      focused = true
      draw()
      if (input) input.setSelectionRange(input.value.length, input.value.length)
    },
    onBlur() {
      focused = false
      draw()
    },
  }
}
