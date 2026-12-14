/**
 * One height scale for every control (button, input, input-number, select, auto-complete): a size name means the
 * same height everywhere, so a `base` input sits level with a `base` button.
 *
 *   xs 24px, sm 28px, base 32px, md 36px, lg 40px
 *
 * Ant Design's small, middle and large are 24, 32 and 40px: the codemod writes xs, base and lg for them, so the
 * heights match.
 */
import { normalizeClass } from 'vue'

export type ControlSize = 'xs' | 'sm' | 'base' | 'md' | 'lg'

export const CONTROL_HEIGHT_PX: Record<ControlSize, number> = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }

// Literal class names so the Tailwind scanner finds them.
export const CONTROL_HEIGHT: Record<ControlSize, string> = { xs: 'h-6', sm: 'h-7', base: 'h-8', md: 'h-9', lg: 'h-10' }
/** Text size and side padding of a field of that height. */
export const FIELD_TEXT: Record<ControlSize, string> = { xs: 'text-xs', sm: 'text-xs', base: 'text-sm', md: 'text-sm', lg: 'text-base' }
export const FIELD_PADDING: Record<ControlSize, string> = { xs: 'px-2', sm: 'px-2', base: 'px-[11px]', md: 'px-3', lg: 'px-3' }
export const FIELD_RADIUS: Record<ControlSize, string> = { xs: 'rounded-md', sm: 'rounded-md', base: 'rounded-lg', md: 'rounded-lg', lg: 'rounded-lg' }

/** The size to render: an unknown name falls back to `base`. */
export const controlSize = (size: string): ControlSize => (size in CONTROL_HEIGHT ? (size as ControlSize) : 'base')

// Shared look of a text field's box. The ring is inset, so the box is exactly the height of its size.
export const FIELD_BOX =
  'bg-surface text-ink inset-ring transition-[box-shadow,background-color] duration-fast ease-standard motion-reduce:transition-none ' +
  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ' +
  // Expressive layer: the focus outline grows in from 0 instead of appearing at once.
  'expressive:transition-[box-shadow,background-color,outline-width,outline-offset] expressive:duration-fast'
export const FIELD_TONE: Record<string, string> = {
  default: 'inset-ring-border-strong hover:inset-ring-primary has-[:focus-visible]:inset-ring-primary',
  error: 'inset-ring-danger',
  warning: 'inset-ring-warning',
}
/**
 * Classes for the native control inside an element field (`<input>`, `<textarea>`). The field draws the box, so the
 * control must carry none of its own: a host that styles native controls from its base layer (@tailwindcss/forms
 * gives every text input a 1px border, a 1rem font size and a ring on focus; every checkbox and radio a border, a
 * tick image and a ring) would otherwise show a second box inside the field. A utility beats the base layer.
 */
export const NATIVE_CONTROL_RESET = 'border-0 bg-none text-[length:inherit] focus:ring-0 focus:ring-offset-0'
export const FIELD_DISABLED = 'bg-surface-sunken text-ink-faint cursor-not-allowed hover:inset-ring-border-strong'

// A width the page sets on the root (`class="w-48"`, `class="flex-1"`), with or without a variant prefix.
const SETS_WIDTH = /(?:^|\s)!?(?:[\w-]+:)*(?:w-|size-|flex-|grow|basis-)/
// A minimum or maximum width the page sets on the root.
const BOUNDS_WIDTH = /(?:^|\s)!?(?:[\w-]+:)*(?:min-w-|max-w-)/

/**
 * The default width of a field, unless the page's own class sets one. Two width utilities on one element do not
 * resolve by the order they are written in, so the default has to step aside.
 */
export const fieldWidth = (pageClass: unknown, fallback: string): string | null => {
  const page = normalizeClass(pageClass)
  if (SETS_WIDTH.test(page)) return null
  // A minimum or maximum bounds a width default (ant-design's inputs are 100% wide inside any max-width), but it
  // replaces a minimum default: two min-width utilities, or a max below the min, do not resolve by order either.
  return fallback.startsWith('min-w-') && BOUNDS_WIDTH.test(page) ? null : fallback
}

// A display the page sets on the root (`class="flex"`, `class="grid"`), without a variant prefix.
const SETS_DISPLAY = /(?:^|\s)!?(?:flex|grid|block|inline-block|inline-grid|inline|contents|hidden|table)(?=\s|$)/

/** The default display of a root, unless the page's own class sets one: two display utilities do not resolve by order. */
export const ownDisplay = (pageClass: unknown, fallback: string): string | null => (SETS_DISPLAY.test(normalizeClass(pageClass)) ? null : fallback)
