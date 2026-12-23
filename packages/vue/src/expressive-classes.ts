// Class lists of the expressive layer for floating panels. Literal strings, so the Tailwind scanner finds them.
// Every class sits behind `expressive:` (data-motion, no reduced motion) or `depth:` (data-look): without the
// switches none of them applies, and the panel renders as it always did.

export { GLASS, PANEL_ORIGIN, PANEL_POP } from '@ispa-tech/element-core'

/** One of the first eight options: fades in a little after the one before it. */
export const OPTION_STAGGER = 'expressive:animate-fade-in expressive:[animation-duration:120ms] expressive:[animation-delay:calc(var(--i)*15ms)]'
export const STAGGER_LIMIT = 8

/** Modal: the dark area fades in a little faster than the base duration, the panel pops in with a spring. */
export const MODAL_MASK = 'expressive:open:[animation-duration:200ms]'
export const MODAL_POP = 'expressive:animate-pop-in expressive:[animation-duration:220ms]'

/** Notifications and toasts slide in from the edge a little faster than the slow duration; a toast stack reflows smoothly. */
export const EDGE_SLIDE = 'expressive:[animation-duration:280ms]'
export const CONFIRM_POP = 'expressive:open:animate-pop-in expressive:open:[animation-duration:220ms]'
export const STACK_MOVE = 'expressive:transition-transform expressive:duration-base expressive:ease-smooth'
