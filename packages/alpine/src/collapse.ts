import { REVEAL_EVENT, panelIndexOf } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

export type CollapseOptions = {
  /** At most one panel is open: opening a panel closes the others. */
  accordion?: boolean
}

/**
 * `x-data="ispaCollapse({ accordion })"` on the root of `<x-ispa::collapse accordion>`, whose children are
 * `<details data-key>` panels. The `<details>` open and close by themselves with no JavaScript; this adds what the
 * browser may not do (close the others in accordion mode, also where the `name` attribute of `<details>` is not
 * supported) and dispatches `change` like `i-collapse`: the open key (null when all are closed) in accordion
 * mode, the list of open keys otherwise. An `ispa:reveal` event from inside a panel opens that panel.
 */
export function ispaCollapse(options: CollapseOptions = {}) {
  let stop: (() => void) | null = null

  return {
    init(this: Magics) {
      const root = this.$el
      // Only the panels of this collapse: one inside a panel's content has its own `x-data`.
      const panels = () => Array.from(root.children).filter((el): el is HTMLDetailsElement => el instanceof HTMLDetailsElement)
      const keyOf = (panel: HTMLDetailsElement) => panel.dataset.key ?? String(panels().indexOf(panel))

      // The server writes one open panel in accordion mode; if a page sent several, only the first one stays open.
      if (options.accordion) panels().filter((panel) => panel.open).slice(1).forEach((panel) => (panel.open = false))

      let last = JSON.stringify(panels().filter((panel) => panel.open).map(keyOf))
      // `toggle` does not bubble, so it is heard in the capture phase.
      const onToggle = (event: Event) => {
        const panel = event.target
        if (!(panel instanceof HTMLDetailsElement) || panel.parentElement !== root) return
        if (options.accordion && panel.open) panels().filter((other) => other !== panel && other.open).forEach((other) => (other.open = false))
        const open = panels().filter((p) => p.open).map(keyOf)
        const now = JSON.stringify(open)
        // The closing of the others fires their own `toggle` events: say it once.
        if (now === last) return
        last = now
        this.$dispatch('change', options.accordion ? (open[0] ?? null) : open)
      }
      root.addEventListener('toggle', onToggle, true)
      // A field inside a closed panel raises `ispa:reveal` (the form's error summary does): open the panel that holds it.
      const onReveal = (event: Event) => {
        const panel = panels()[panelIndexOf(root, event.target, '[data-part="panel"]')]
        if (panel && !panel.open) panel.open = true
      }
      root.addEventListener(REVEAL_EVENT, onReveal)
      stop = () => {
        root.removeEventListener('toggle', onToggle, true)
        root.removeEventListener(REVEAL_EVENT, onReveal)
      }
    },

    destroy() {
      stop?.()
      stop = null
    },
  }
}
