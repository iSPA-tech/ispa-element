import type { Recipe } from './types.ts'

export const sliderRecipe: Recipe = {
  block: 'ispa-slider',
  // 16px to the eye; the pointer gets 24px, and 44px with a finger.
  root: 'relative mx-2 flex h-4 touch-none items-center select-none before:absolute before:inset-x-0 before:-inset-y-1 pointer-coarse:before:-inset-y-3.5',
  parts: {
    // In forced colours the rail is hollow and the part up to the value is filled.
    rail: { base: 'absolute inset-x-0 h-1 rounded-full bg-track forced-colors:border forced-colors:border-[CanvasText]' },
    track: { base: 'absolute left-0 h-1 w-(--slider-pos) rounded-full' },
    handle: {
      base: 'absolute left-(--slider-pos) size-4 -translate-x-1/2 rounded-full bg-surface outline-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus expressive:transition-transform expressive:duration-fast forced-colors:border-2',
    },
    // The native range of plain HTML lies over the drawing. It reaches half a handle past both ends, so its own thumb is where ours is.
    input: { base: 'absolute -inset-x-2 inset-y-0 w-[calc(100%+16px)] cursor-[inherit] opacity-0 [direction:ltr]', reset: 'input' },
    tooltip: {
      base: 'pointer-events-none invisible absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-md bg-ink px-2 py-0.5 text-xs whitespace-nowrap text-surface tabular-nums',
    },
  },
  variants: {
    state: {
      enabled: { root: 'cursor-pointer', parts: { track: 'bg-primary-mark forced-colors:bg-[Highlight]', handle: 'inset-ring-2 inset-ring-primary-mark forced-colors:border-[Highlight]' } },
      disabled: { root: 'cursor-not-allowed', parts: { track: 'bg-border-strong forced-colors:bg-[GrayText]', handle: 'inset-ring-2 inset-ring-border-strong forced-colors:border-[GrayText]', tooltip: 'hidden' } },
    },
  },
  defaults: { state: 'enabled' },
  // The value bubble shows under the pointer, with the keyboard focus and while dragging.
  nested: [
    { parent: ':hover', part: 'tooltip', apply: '[@media(hover:hover)]:visible', utility: 'group-hover/slider:visible', deep: true },
    { parent: ':has(:focus-visible)', part: 'tooltip', apply: 'visible', utility: 'group-has-focus-visible/slider:visible', deep: true },
    { parent: '[data-dragging]', part: 'tooltip', apply: 'visible', utility: 'group-data-dragging/slider:visible', deep: true },
    { parent: '[data-dragging]', part: 'handle', apply: 'expressive:scale-110', utility: 'expressive:group-data-dragging/slider:scale-110' },
  ],
  states: [
    { selector: ':has(> :focus-visible) > .ispa-slider__handle', styles: { '': 'outline-2 outline-offset-2 outline-focus' } },
    { selector: ':has(> :disabled)', styles: { '': 'cursor-not-allowed' } },
    { selector: ':has(> :disabled) > .ispa-slider__track', styles: { '': 'bg-border-strong forced-colors:bg-[GrayText]' } },
    { selector: ':has(> :disabled) > .ispa-slider__handle', styles: { '': 'inset-ring-2 inset-ring-border-strong forced-colors:border-[GrayText]' } },
    { selector: ':has(> :disabled) .ispa-slider__tooltip', styles: { '': 'hidden' } },
  ],
}
