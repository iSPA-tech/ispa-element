// The shared look of a text field's box. The Vue fields build their class list from it, and the recipes compose it for the compiled CSS.

type Size = 'xs' | 'sm' | 'base' | 'md' | 'lg'

/** xs 24px, sm 28px (compact), base 32px (the default), md 36px, lg 40px: the same height for every control of that size, from the tokens. */
export const CONTROL_HEIGHT: Record<Size, string> = {
  xs: 'h-(--control-h-xs)',
  sm: 'h-(--control-h-sm)',
  base: 'h-(--control-h)',
  md: 'h-(--control-h-md)',
  lg: 'h-(--control-h-lg)',
}
/** Text size, side padding and radius of a field of that height. */
export const FIELD_TEXT: Record<Size, string> = { xs: 'text-xs', sm: 'text-xs', base: 'text-sm', md: 'text-sm', lg: 'text-base' }
export const FIELD_PADDING: Record<Size, string> = { xs: 'px-2', sm: 'px-2', base: 'px-[11px]', md: 'px-3', lg: 'px-3' }
export const FIELD_RADIUS: Record<Size, string> = { xs: 'rounded-md', sm: 'rounded-md', base: 'rounded-md', md: 'rounded-md', lg: 'rounded-md' }

// Forced colours removes the inset ring that is the edge of a field, so the box gets a border there.
export const FIELD_FILL = 'bg-surface text-ink forced-colors:border forced-colors:border-[CanvasText]'
/** The movement and the focus outline of the box. */
export const FIELD_MOVE =
  'transition-[box-shadow,background-color] duration-fast ease-standard motion-reduce:transition-none ' +
  'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-0'
/** The box in one string. The ring is inset, so the box is exactly the height of its size. */
export const FIELD_BOX = `${FIELD_FILL} inset-ring ${FIELD_MOVE}`
/**
 * Focus of a field box: the 1px ring takes the colour and a soft 3px halo of it hugs the box. No offset outline:
 * a field is thin at rest and stays thin when focused (owner 2026-12-26). The halo is an outline, not a second
 * box-shadow: the compiled CSS writes one box-shadow per rule and cannot join two from different rules.
 */
export const fieldFocus = (colour: 'focus' | 'danger' | 'warning') => `has-[:focus-visible]:inset-ring-${colour} has-[:focus-visible]:outline-${colour}/20`
export const FIELD_TONE: Record<string, string> = {
  default: `inset-ring-border-strong hover:inset-ring-ink-faint/60 ${fieldFocus('focus')}`,
  // The thicker edge tells an invalid field in forced colours, where its red is replaced.
  error: `inset-ring-danger forced-colors:border-2 ${fieldFocus('danger')}`,
  warning: `inset-ring-warning ${fieldFocus('warning')}`,
}
export const FIELD_DISABLED = 'bg-surface-sunken text-ink-faint cursor-not-allowed hover:inset-ring-border-strong forced-colors:border-[GrayText] forced-colors:text-[GrayText]'
/**
 * For the native control inside an element field (`<input>`, `<textarea>`). The field draws the box, so the control must carry none
 * of its own: a host that styles native controls from its base layer (@tailwindcss/forms gives every text input a 1px border, a
 * 1rem font size and a ring on focus; every checkbox and radio a border, a tick image and a ring) would otherwise show a second box
 * inside the field. A utility beats the base layer.
 */
export const NATIVE_CONTROL_RESET = 'border-0 bg-none text-[length:inherit] focus:ring-0 focus:ring-offset-0'
/** Text attached before or after a field. */
export const FIELD_ADDON = 'flex shrink-0 items-center bg-surface-sunken text-ink-muted inset-ring inset-ring-border-strong forced-colors:border forced-colors:border-[CanvasText]'
