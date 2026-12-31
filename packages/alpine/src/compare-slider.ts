import { clampPercent, onRestored } from '@ispa-tech/element-core'

export type CompareSliderOptions = {
  /** The divider position, 0 to 100. A value outside is clamped; a non-number is 50. */
  value?: number | string | null
}

/**
 * `x-data="ispaCompareSlider({ value })"` on the root of a `<x-ispa::compare-slider>`. `pos` is the divider position
 * (0..100); the root writes it as `--pos` and the range input calls `set(value)` on `input`. The range is written
 * hidden by the server and shown by `x-bind:hidden="false"`, so without JavaScript the box is a static 50/50 split.
 */
export function ispaCompareSlider(options: CompareSliderOptions = {}) {
  let stop = () => {}
  return {
    pos: clampPercent(options.value),
    init(this: { $el: HTMLElement; pos: number }) {
      const input = this.$el.querySelector<HTMLInputElement>('input[type="range"]')
      if (input) stop = onRestored(input, () => (this.pos = clampPercent(input.value, this.pos)))
    },
    destroy: () => stop(),
    set(this: { pos: number }, value: unknown) {
      this.pos = clampPercent(value, this.pos)
    },
  }
}
