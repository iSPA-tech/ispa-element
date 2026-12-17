import { detectPlatform } from '@ispa-tech/element-core'

/**
 * `x-data="ispaAppDownload"` on the root of a `<x-ispa::app-download>`. It reads the visitor's platform once and writes
 * it to `data-platform` on the root; the link for that platform then takes the primary look through CSS alone. The
 * server markup has no `data-platform`, so both links start neutral and only colours change: nothing moves.
 */
export function ispaAppDownload() {
  return {
    init(this: { $el: HTMLElement }) {
      this.$el.dataset.platform = detectPlatform()
    },
  }
}
