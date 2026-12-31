import { ratioOf, sliderKey, snapToStep } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

export type SliderOptions = {
  value?: number
  min?: number
  max?: number
  step?: number
}

/**
 * `x-data="ispaSlider({ value, min, max, step })"` around a native `input[type="range"]` and an optional
 * `[data-part="tooltip"]` bubble. The native input does the pointer work and posts under its `name`; Alpine adds the
 * value bubble and the filled part of the rail (the root's `--slider-pos`), moves with the same keys as `i-slider`
 * (arrows by a step, PageUp and PageDown by a tenth, Home and End), and marks the root with `data-dragging` while the
 * pointer is down. Bind the value with `x-modelable="value"`; `change` carries the number on every move and
 * `after-change` carries it when a move ends.
 */
export function ispaSlider(options: SliderOptions = {}) {
  const min = options.min ?? 0
  const max = options.max ?? 100
  const step = options.step ?? 1

  let input: HTMLInputElement | null = null
  let bubble: HTMLElement | null = null
  let stopListening: (() => void) | null = null

  type Ctx = Magics & { value: number; show(): void; repaint(): void; read(): void; move(next: number, finished: boolean): void }

  return {
    value: snapToStep(options.value ?? min, min, max, step),

    init(this: Ctx) {
      const root = this.$el
      input = root.querySelector<HTMLInputElement>('input[type="range"]')
      bubble = root.querySelector<HTMLElement>('[data-part="tooltip"]')
      // The bubble would show a stale number without Alpine, so the server markup hides it.
      if (bubble) bubble.hidden = false
      if (!input) return

      const field = input
      const onInput = () => this.move(snapToStep(Number(field.value), min, max, step), false)
      const onChange = (event: Event) => {
        // The native event stays here: the root's `change` carries the number.
        event.stopPropagation()
        this.$dispatch('after-change', this.value)
      }
      const onKeydown = (event: KeyboardEvent) => {
        if (field.disabled || event.altKey || event.ctrlKey || event.metaKey) return
        const next = sliderKey(event.key, this.value, min, max, step)
        if (next === null) return
        event.preventDefault()
        this.move(next, true)
      }
      const onDown = () => root.setAttribute('data-dragging', '')
      const onUp = () => root.removeAttribute('data-dragging')

      field.addEventListener('input', onInput)
      field.addEventListener('change', onChange)
      field.addEventListener('keydown', onKeydown)
      field.addEventListener('pointerdown', onDown)
      // The pointer may be released away from the rail: the window hears it.
      window.addEventListener('pointerup', onUp)
      field.addEventListener('pointerup', onUp)
      field.addEventListener('pointercancel', onUp)
      stopListening = () => {
        field.removeEventListener('input', onInput)
        field.removeEventListener('change', onChange)
        field.removeEventListener('keydown', onKeydown)
        field.removeEventListener('pointerdown', onDown)
        window.removeEventListener('pointerup', onUp)
        field.removeEventListener('pointerup', onUp)
        field.removeEventListener('pointercancel', onUp)
      }

      this.$watch('value', () => this.repaint())
      this.show()
    },

    /** Write the value to the input, the bubble and the rail. */
    repaint(this: Ctx) {
      if (input && Number(input.value) !== this.value) input.value = String(this.value)
      this.show()
    },

    /** Take the value over that is in the input. */
    read(this: Ctx) {
      if (input) this.value = snapToStep(Number(input.value), min, max, step)
      this.show()
    },

    /** Write the value to the bubble and the rail. */
    show(this: Ctx) {
      this.$el.style.setProperty('--slider-pos', `${ratioOf(this.value, min, max) * 100}%`)
      if (bubble) bubble.textContent = String(this.value)
    },

    /** A move from the keyboard also writes the input; `finished` ends the change, as a key press does. */
    move(this: Ctx, next: number, finished: boolean) {
      if (input && Number(input.value) !== next) input.value = String(next)
      const changed = next !== this.value
      this.value = next
      this.show()
      if (changed) this.$dispatch('change', next)
      if (finished && changed) this.$dispatch('after-change', next)
    },

    destroy() {
      stopListening?.()
      stopListening = null
    },
  }
}
