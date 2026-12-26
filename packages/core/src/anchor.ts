import { autoUpdate, computePosition, flip, offset as offsetBy, shift, size, type Placement as FloatingPlacement } from '@floating-ui/dom'

/** Where the floating element sits, in floating-ui names (`top-start`) or 0.x names (`topLeft`). */
export type Placement =
  | FloatingPlacement
  | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight' | 'leftTop' | 'leftBottom' | 'rightTop' | 'rightBottom'

const OLD_PLACEMENTS: Record<string, FloatingPlacement> = {
  topLeft: 'top-start',
  topRight: 'top-end',
  bottomLeft: 'bottom-start',
  bottomRight: 'bottom-end',
  leftTop: 'left-start',
  leftBottom: 'left-end',
  rightTop: 'right-start',
  rightBottom: 'right-end',
}

/** Distance kept from the viewport edge, in px. */
const EDGE = 8

/**
 * Keep `floating` beside `trigger` while it is shown: positioned with `position: fixed`, flipped to the other
 * side when it does not fit, shifted to stay inside the viewport, and updated on scroll and resize.
 * The side in use is written to `data-placement` (floating-ui name), for an arrow or a transform origin.
 * With `fitHeight`, the height left on that side is written to `--ispa-available-height`, for a panel that scrolls.
 * Returns a function that stops the updates; call it when the floating element is hidden or removed.
 */
export function anchorTo(trigger: Element, floating: HTMLElement, opts: { placement: Placement; offset?: number; fitHeight?: boolean }): () => void {
  const placement = OLD_PLACEMENTS[opts.placement] ?? (opts.placement as FloatingPlacement)
  let stopped = false
  const update = () => {
    void computePosition(trigger, floating, {
      placement,
      strategy: 'fixed',
      middleware: [
        offsetBy(opts.offset ?? 8),
        flip({ padding: EDGE }),
        shift({ padding: EDGE }),
        ...(opts.fitHeight
          ? [size({ padding: EDGE, apply: ({ availableHeight }) => floating.style.setProperty('--ispa-available-height', `${Math.max(96, Math.floor(availableHeight))}px`) })]
          : []),
      ],
    }).then((result) => {
      if (stopped) return
      // Important: pages built with Tailwind's `important` mode (base-admin, client sites) turn utilities such as
      // `top-0` into `!important` rules, which beat a plain inline style.
      floating.style.setProperty('position', 'fixed', 'important')
      floating.style.setProperty('left', `${result.x}px`, 'important')
      floating.style.setProperty('top', `${result.y}px`, 'important')
      floating.dataset.placement = result.placement
    })
  }
  const stop = autoUpdate(trigger, floating, update)
  return () => {
    stopped = true
    stop()
  }
}
