import type { Magics } from './types.ts'

/**
 * `x-data="ispaAlert()"` with `x-show="visible"` on an alert that can be dismissed. `close()` hides it and
 * dispatches a `close` event. Bind the state with `x-modelable="visible"`. An alert without a dismiss button
 * needs no component.
 */
export function ispaAlert(options: { visible?: boolean } = {}) {
  return {
    visible: options.visible ?? true,
    close(this: Magics & { visible: boolean }) {
      this.visible = false
      this.$dispatch('close')
    },
  }
}
