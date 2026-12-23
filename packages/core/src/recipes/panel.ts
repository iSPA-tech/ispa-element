// The expressive layer of floating panels, for the recipes and for the Vue components without one. Every class sits behind `expressive:`
// (data-motion, no reduced motion) or `depth:` (data-look): without the switches none of them applies.

/** The panel's scale origin follows the side the floating helper reports in `data-placement`, flips included. */
export const PANEL_ORIGIN =
  'expressive:data-[placement^=top]:origin-bottom expressive:data-[placement^=bottom]:origin-top ' +
  'expressive:data-[placement^=left]:origin-right expressive:data-[placement^=right]:origin-left'

/** A floating panel (select, dropdown, popover, tooltip, popconfirm): fades and scales in from its anchor. */
export const PANEL_POP = `expressive:animate-pop-in expressive:[animation-duration:160ms] ${PANEL_ORIGIN}`

/** A frosted surface for a floating panel. */
export const GLASS = 'depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift'
