import { onRestored } from '@ispa-tech/element-core'
import { onFormReset } from './form-reset.ts'

export type CheckboxGroupOptions = {
  /** The most boxes that can be chosen; 0 means no limit. */
  max?: number
  /** The text shown when the limit is reached (already translated, `{max}` filled in). */
  text?: string
}

/**
 * `x-data="ispaCheckboxGroup({ max, text })"` on the root of a `<x-ispa::checkbox-group>` that has a `max`. After each
 * change it counts the ticked boxes: at the limit the unticked ones are disabled and `message` holds the text for the
 * polite live line; below it the boxes this script disabled are enabled again and `message` is empty. A box the page
 * disabled itself is never touched. The server never writes the lock, so a page without the script still posts every
 * box, and the server must check the count.
 */
export function ispaCheckboxGroup(options: CheckboxGroupOptions = {}) {
  let stop = () => {}
  return {
    message: '',
    init(this: { $el: HTMLElement; sync: () => void }) {
      const stops = [onFormReset(this.$el, () => this.sync()), onRestored(this.$el, () => this.sync())]
      stop = () => stops.forEach((off) => off())
      this.$el.addEventListener('change', () => this.sync())
      this.sync()
    },
    sync(this: { $el: HTMLElement; message: string }) {
      const boxes = Array.from(this.$el.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
      const max = options.max ?? 0
      const full = max > 0 && boxes.filter((box) => box.checked).length >= max
      for (const box of boxes) {
        if (full && !box.checked) {
          if (!box.disabled) {
            box.disabled = true
            box.dataset.locked = ''
          }
        } else if ('locked' in box.dataset) {
          box.disabled = false
          delete box.dataset.locked
        }
      }
      this.message = full ? (options.text ?? '') : ''
    },
    destroy: () => stop(),
  }
}
