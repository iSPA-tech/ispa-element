/**
 * One height scale for every control (button, input, input-number, select, auto-complete): a size name means the
 * same height everywhere, so a `base` input sits level with a `base` button.
 *
 *   xs 24px, sm 28px, base 32px, md 36px, lg 40px
 *
 * The small, middle and large sizes of 0.x are 24, 32 and 40px: the codemod writes xs, base and lg for them, so the
 * heights match.
 */
import { normalizeClass } from 'vue'

export type ControlSize = 'xs' | 'sm' | 'base' | 'md' | 'lg'

export const CONTROL_HEIGHT_PX: Record<ControlSize, number> = { xs: 24, sm: 28, base: 32, md: 36, lg: 40 }

// The class names are in the core, where the compiled CSS reads them too.
export { CONTROL_HEIGHT, FIELD_ADDON, FIELD_BOX, FIELD_DISABLED, FIELD_PADDING, FIELD_RADIUS, FIELD_TEXT, FIELD_TONE, NATIVE_CONTROL_RESET } from '@ispa-tech/element-core'

/** The size to render: an unknown name falls back to `base`. */
export const controlSize = (size: string): ControlSize => (Object.hasOwn(CONTROL_HEIGHT_PX, size) ? (size as ControlSize) : 'base')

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
  // A minimum or maximum bounds a width default (an input is 100% wide inside any max-width), but it
  // replaces a minimum default: two min-width utilities, or a max below the min, do not resolve by order either.
  return fallback.startsWith('min-w-') && BOUNDS_WIDTH.test(page) ? null : fallback
}

// A display the page sets on the root (`class="flex"`, `class="grid"`), without a variant prefix.
const SETS_DISPLAY = /(?:^|\s)!?(?:flex|grid|block|inline-block|inline-grid|inline|contents|hidden|table)(?=\s|$)/

/** The default display of a root, unless the page's own class sets one: two display utilities do not resolve by order. */
export const ownDisplay = (pageClass: unknown, fallback: string): string | null => (SETS_DISPLAY.test(normalizeClass(pageClass)) ? null : fallback)
