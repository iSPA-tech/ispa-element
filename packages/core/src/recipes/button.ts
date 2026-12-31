import type { Recipe, RecipeStyle } from './types.ts'

// The class tables of a button. The Vue button builds its class list from them, and the recipe below composes them for the compiled CSS.

export const BUTTON_SIZE = {
  // The height of a field of the same size, from the same tokens: 24, 28 (compact), 32 (the default), 36 and 40px.
  xs: 'h-(--control-h-xs) px-2 text-xs',
  sm: 'h-(--control-h-sm) px-2.5 text-xs',
  base: 'h-(--control-h) px-3 text-sm',
  md: 'h-(--control-h-md) px-3 text-sm',
  lg: 'h-(--control-h-lg) px-3.5 text-base',
}

/**
 * A circle button without a label: as wide as it is high, whatever is in it. CSS cannot see that text is missing, so the component adds it
 * (`circle` and no label), and plain HTML has the class `ispa-button--icon-only`. It comes after the padding of the size, which it takes away.
 * The width keeps a flex column from stretching it; it has no weight, so a width of the page wins.
 */
export const BUTTON_ICON_ONLY = 'aspect-square shrink-0 px-0 [:where(&)]:w-fit'

// `link` is text in the brand colour, underlined on hover: the plain brand colour is too dark to read on a dark surface. `text` is the
// full text colour with a soft fill on hover, `ghost` the muted one. `dashed` is a neutral button with a dashed edge, drawn as an outline,
// so it adds nothing to the height; the focus outline takes its place while focused.
export const BUTTON_LOOK = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover inset-ring-transparent',
  ghost: 'bg-transparent text-ink-muted hover:bg-surface-sunken hover:text-ink inset-ring-transparent',
  neutral: 'bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover',
  'tone-success': 'bg-success-soft text-success-ink inset-ring-transparent hover:opacity-90',
  'tone-warning': 'bg-warning-soft text-warning-ink inset-ring-transparent hover:opacity-90',
  'tone-danger': 'bg-danger-soft text-danger-ink inset-ring-transparent hover:opacity-90',
  'tone-info': 'bg-info-soft text-info-ink inset-ring-transparent hover:opacity-90',
  link: 'bg-transparent text-primary-ink underline-offset-4 hover:underline inset-ring-transparent',
  text: 'bg-transparent text-ink hover:bg-surface-sunken inset-ring-transparent',
  dashed: 'bg-surface text-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-border-strong hover:text-primary-ink hover:outline-primary',
}

/** A destructive action, in the style of the look it is on. */
export const BUTTON_LOOK_DANGER = {
  primary: 'bg-danger text-white hover:bg-danger-hover inset-ring-transparent',
  neutral: 'bg-surface text-danger-ink inset-ring-danger hover:bg-danger-soft',
  dashed: 'bg-surface text-danger-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-danger hover:bg-danger-soft',
  ghost: 'bg-transparent text-danger-ink hover:bg-danger-soft inset-ring-transparent',
  text: 'bg-transparent text-danger-ink hover:bg-danger-soft inset-ring-transparent',
  link: 'bg-transparent text-danger-ink hover:opacity-80 inset-ring-transparent',
}

/** Without the hover: a button that is disabled or busy. */
export const BUTTON_LOOK_OFF = {
  link: 'bg-transparent text-ink-faint inset-ring-transparent',
  text: 'bg-transparent text-ink-faint inset-ring-transparent',
  dashed: 'bg-surface text-ink-faint inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-border',
  primary: 'bg-primary text-on-primary inset-ring-transparent',
  ghost: 'bg-transparent text-ink-muted inset-ring-transparent',
  neutral: 'bg-surface text-ink-faint inset-ring-border',
  'tone-success': 'bg-success-soft text-success-ink inset-ring-transparent',
  'tone-warning': 'bg-warning-soft text-warning-ink inset-ring-transparent',
  'tone-danger': 'bg-danger-soft text-danger-ink inset-ring-transparent',
  'tone-info': 'bg-info-soft text-info-ink inset-ring-transparent',
}

// Forced colours removes the inset ring and replaces the fill, which leaves bare text: every button but a link gets a border, and a
// link button the colour of a link. A dashed button has its outline already.
export const BUTTON_FORCED = 'forced-colors:border forced-colors:border-[ButtonText]'
export const BUTTON_FORCED_LINK = 'forced-colors:text-[LinkText]'

// GrayText says disabled in forced colours, at full strength: faded grey is hard to read there.
export const BUTTON_DISABLED =
  'pointer-events-none select-none opacity-50 cursor-not-allowed! ' +
  'forced-colors:opacity-100 forced-colors:border-[GrayText] forced-colors:outline-[GrayText] forced-colors:text-[GrayText]'
// Without `pointer-events-none`, so a tooltip on it still opens.
export const BUTTON_BUSY = 'select-none cursor-not-allowed!'
/** A look without what answers the pointer, for a busy button: it keeps its colour, the spinner says it is busy. */
export const withoutHover = (look: string) => look.split(' ').filter((utility) => !/(?:hover|active):/.test(utility)).join(' ')
// The expressive layer: a press and a 1px lift on enabled buttons that are not a link or text, a soft shadow on filled ones.
export const BUTTON_PRESS = 'expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px'
export const BUTTON_DEPTH = 'depth:shadow-soft depth:hover:shadow-lift'

type Look = keyof typeof BUTTON_LOOK
// A ring colour and its width, or a transition and its duration, have to sit in one class to be compiled.
const EDGE = 'inset-ring shadow-none transition-all duration-150'
const lively = (look: Look) => (look === 'link' || look === 'text' ? '' : BUTTON_PRESS)
const filled = (look: Look) => (look === 'primary' ? BUTTON_DEPTH : '')
const compose = (...classes: string[]) => classes.filter(Boolean).join(' ')
const forced = (look: Look) => (look === 'link' ? BUTTON_FORCED_LINK : look === 'dashed' ? '' : BUTTON_FORCED)

/** The name in the class, and the entry of the tables it draws. */
const LOOKS: Record<string, Look> = {
  default: 'neutral', primary: 'primary', ghost: 'ghost', success: 'tone-success', warning: 'tone-warning', danger: 'tone-danger', info: 'tone-info',
  link: 'link', text: 'text', dashed: 'dashed',
}
const DANGERS: Record<string, keyof typeof BUTTON_LOOK_DANGER> = {
  'default-danger': 'neutral', 'primary-danger': 'primary', 'dashed-danger': 'dashed', 'ghost-danger': 'ghost', 'text-danger': 'text', 'link-danger': 'link',
}
const looks: Record<string, string> = {
  ...Object.fromEntries(Object.entries(LOOKS).map(([name, look]) => [name, compose(EDGE, BUTTON_LOOK[look], lively(look), filled(look), forced(look))])),
  ...Object.fromEntries(Object.entries(DANGERS).map(([name, look]) => [name, compose(EDGE, BUTTON_LOOK_DANGER[look], lively(look), filled(look), forced(look))])),
}
const off = (state: (look: Look) => string) => Object.fromEntries(Object.entries({ ...LOOKS, ...DANGERS }).map(([name, look]) => [name, compose(EDGE, state(look))]))
// The text colours of a look once more for a link: a host theme colours `a:hover`, which is stronger than one class.
const linkText = (look: string) => compose('no-underline', ...look.split(' ').filter((utility) => /^(?:hover:)?text-/.test(utility)))

/** The block is the `<button>` or the `<a>`. Disabled and busy come from its attributes, so they need no class. */
export const buttonRecipe: Recipe = {
  block: 'ispa-button',
  root: 'inline-flex items-center justify-center gap-1.5 rounded-md font-normal',
  reset: 'button',
  parts: {
    icon: { base: 'size-4 shrink-0' },
    // motion-reduce: an endless spin never settles under the clamp of the tokens; the ring is static there.
    spinner: { base: 'size-3 shrink-0 rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none forced-colors:border-r-[ButtonFace]' },
  },
  variants: {
    look: looks,
    size: { ...BUTTON_SIZE, md: { root: BUTTON_SIZE.md, parts: { spinner: 'size-4' } }, lg: { root: BUTTON_SIZE.lg, parts: { spinner: 'size-4' } } } satisfies Record<string, RecipeStyle>,
  },
  defaults: { look: 'default', size: 'base' },
  flags: { square: 'rounded-none', round: 'rounded-full', block: 'w-full', 'icon-only': BUTTON_ICON_ONLY },
  states: [
    { selector: ':any-link', styles: Object.fromEntries(Object.entries(looks).map(([name, look]) => [name, linkText(look)])) },
    // A disabled filled button has the one grey look.
    {
      selector: ':is(:disabled, [aria-disabled="true"]):not([aria-busy="true"])',
      styles: off((look) => compose(BUTTON_LOOK_OFF[look === 'primary' ? 'neutral' : look], BUTTON_DISABLED)),
    },
    { selector: '[aria-busy="true"]', styles: Object.fromEntries(Object.entries(looks).map(([name, look]) => [name, compose(withoutHover(look), BUTTON_BUSY)])) },
  ],
}
