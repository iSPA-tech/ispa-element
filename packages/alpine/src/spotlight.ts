import { trackPointer } from '@ispa-tech/element-core'

/**
 * `x-data="ispaSpotlight"` on the root of a `<x-ispa::card spotlight>`. Keeps `--x` and `--y` on the card while a mouse
 * moves over it, for the spotlight that follows the pointer. A touch screen gets nothing.
 */
export function ispaSpotlight() {
  let stop: (() => void) | null = null
  return {
    init(this: { $el: HTMLElement }) {
      stop = trackPointer(this.$el)
    },
    destroy() {
      stop?.()
    },
  }
}
