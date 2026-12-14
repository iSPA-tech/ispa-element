// Class lists of the expressive layer for floating panels. Literal strings, so the Tailwind scanner finds them.
// Every class sits behind `expressive:` (data-motion, no reduced motion) or `depth:` (data-look): without the
// switches none of them applies, and the panel renders as it always did.

/** The panel's scale origin follows the side the floating helper reports in `data-placement`, flips included. */
export const PANEL_ORIGIN =
  'expressive:data-[placement^=top]:origin-bottom expressive:data-[placement^=bottom]:origin-top ' +
  'expressive:data-[placement^=left]:origin-right expressive:data-[placement^=right]:origin-left'

/** A floating panel (select, dropdown, popover, tooltip, popconfirm): fades and scales in from its anchor. */
export const PANEL_POP = `expressive:animate-pop-in expressive:[animation-duration:160ms] ${PANEL_ORIGIN}`

/** A frosted surface for a floating panel. */
export const GLASS = 'depth:bg-glass depth:backdrop-blur-sm depth:inset-ring-glass-line depth:shadow-lift'

/** One of the first eight options: fades in a little after the one before it. */
export const OPTION_STAGGER = 'expressive:animate-fade-in expressive:[animation-duration:120ms] expressive:[animation-delay:calc(var(--i)*15ms)]'
export const STAGGER_LIMIT = 8

/** Modal: the dark area fades in a little faster than the base duration, the panel pops in with a spring. */
export const MODAL_MASK = 'expressive:open:[animation-duration:200ms]'
export const MODAL_POP = 'expressive:animate-pop-in expressive:[animation-duration:220ms]'

/** Drawer: the panel slides in from the edge it is on. The side's offset is given to the `drawer-in` keyframes. */
export const DRAWER_FROM: Record<string, string> = {
  right: 'expressive:animate-drawer-in expressive:[--drawer-x:100%] expressive:[--drawer-y:0px]',
  left: 'expressive:animate-drawer-in expressive:[--drawer-x:-100%] expressive:[--drawer-y:0px]',
  top: 'expressive:animate-drawer-in expressive:[--drawer-x:0px] expressive:[--drawer-y:-100%]',
  bottom: 'expressive:animate-drawer-in expressive:[--drawer-x:0px] expressive:[--drawer-y:100%]',
}

/** Notifications and toasts slide in from the edge a little faster than the slow duration; a toast stack reflows smoothly. */
export const EDGE_SLIDE = 'expressive:[animation-duration:280ms]'
export const CONFIRM_POP = 'expressive:open:animate-pop-in expressive:open:[animation-duration:220ms]'
export const STACK_MOVE = 'expressive:transition-transform expressive:duration-base expressive:ease-smooth'
