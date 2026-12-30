import type { Magics } from './types.ts'

type Value = boolean | string | number

export type SwitchOptions = {
  value?: Value | null
  /** Value when on. Default true. */
  on?: Value
  /** Value when off. Default false. */
  off?: Value
}

const tokens = (classes: string | undefined) => (classes ?? '').split(/\s+/).filter(Boolean)

/**
 * `x-data="ispaSwitch({ value, on, off })"` around a `button[role="switch"]`. Mirrors `i-switch`: a click (or
 * Space and Enter, because the control is a native button) toggles the value. The markup is in its final state;
 * on a change, each element inside swaps the classes in `data-class-on` and `data-class-off`, and an element with
 * `data-text-on` and `data-text-off` gets the matching text. Bind the value with `x-modelable="value"`; a
 * `change` event carries the new value in `detail`. With a `name` the markup has an `input[data-part="input"]` that posts the
 * value: it takes the text in its `data-on` or `data-off`.
 */
export function ispaSwitch(options: SwitchOptions = {}) {
  const on = options.on ?? true
  const off = options.off ?? false
  let stopListening: (() => void) | null = null

  return {
    // A value that is neither on nor off becomes a clean "off", as in the Vue component.
    value: options.value === on ? on : off,

    init(this: Magics & { value: Value; sync(): void; toggle(): void }) {
      const button = this.$el.querySelector<HTMLButtonElement>('[role="switch"]')
      const onClick = () => this.toggle()
      button?.addEventListener('click', onClick)
      stopListening = () => button?.removeEventListener('click', onClick)
      this.$watch('value', () => this.sync())
    },

    busy(this: Magics) {
      return this.$el.querySelector('[role="switch"][aria-busy="true"]') !== null
    },

    repaint(this: { sync(): void }) {
      this.sync()
    },

    /** Write the state to the markup. */
    sync(this: Magics & { value: Value }) {
      const checked = this.value === on
      this.$el.querySelector('[role="switch"]')?.setAttribute('aria-checked', checked ? 'true' : 'false')
      const input = this.$el.querySelector<HTMLInputElement>('[data-part="input"]')
      if (input) input.value = (checked ? input.dataset.on : input.dataset.off) ?? ''
      for (const el of this.$el.querySelectorAll<HTMLElement>('[data-class-on], [data-class-off]')) {
        el.classList.remove(...tokens(checked ? el.dataset.classOff : el.dataset.classOn))
        el.classList.add(...tokens(checked ? el.dataset.classOn : el.dataset.classOff))
      }
      for (const el of this.$el.querySelectorAll<HTMLElement>('[data-text-on], [data-text-off]')) {
        // With only an "on" text, it shows in both states.
        const text = checked ? el.dataset.textOn : el.dataset.textOff || el.dataset.textOn
        el.textContent = text ?? ''
        el.hidden = !text
      }
    },

    toggle(this: Magics & { value: Value; sync(): void }) {
      this.value = this.value === on ? off : on
      this.sync()
      this.$dispatch('change', this.value)
    },

    destroy() {
      stopListening?.()
      stopListening = null
    },
  }
}
