import { anchorTo, type Placement } from '@ispa-tech/element-core'

/**
 * Keep `panel` beside `trigger` while it is shown (the placement helper every Blade overlay shares): fixed position,
 * flipped and shifted to fit the viewport, `data-placement` written for the transform origin. Returns the function
 * that stops the updates; call it when the panel is hidden.
 */
export function placeFloating(trigger: Element, panel: HTMLElement, placement: Placement = 'bottom-start', offset?: number): () => void {
  return anchorTo(trigger, panel, { placement, offset })
}

export type { Placement }
