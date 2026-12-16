import { networkNotice, type NetworkNotice } from '@ispa-tech/element-core'

/**
 * `x-data="ispaNetworkStatus()"` on the root of a `<x-ispa::network-status>`. `state` is `online` (nothing shown),
 * `offline` or `restored` (the back-online text, for 3 seconds). The server writes the bar hidden; the root's
 * `data-state` follows `state` through `x-bind`.
 */
export function ispaNetworkStatus() {
  let stop: (() => void) | null = null
  return {
    state: 'online' as NetworkNotice,
    init(this: { state: NetworkNotice }) {
      const self = this
      stop = networkNotice((next) => (self.state = next))
    },
    destroy() {
      stop?.()
    },
  }
}
