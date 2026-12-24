import type { Recipe } from './types.ts'

export const sliderRecipe: Recipe = {
  block: 'ispa-slider',
  root: 'relative mx-2 flex h-4 touch-none items-center select-none',
  parts: {
    rail: { base: 'absolute inset-x-0 h-1 rounded-full bg-border' },
    track: { base: 'absolute left-0 h-1 w-(--slider-pos) rounded-full' },
    handle: {
      base: 'absolute left-(--slider-pos) size-4 -translate-x-1/2 rounded-full bg-surface outline-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus expressive:transition-transform expressive:duration-fast',
    },
    tooltip: {
      base: 'pointer-events-none invisible absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-md bg-ink px-2 py-0.5 text-xs whitespace-nowrap text-surface tabular-nums',
    },
  },
  variants: {
    state: {
      enabled: { root: 'cursor-pointer', parts: { track: 'bg-primary', handle: 'inset-ring-2 inset-ring-primary' } },
      disabled: { root: 'cursor-not-allowed', parts: { track: 'bg-border-strong', handle: 'inset-ring-2 inset-ring-border-strong', tooltip: 'hidden' } },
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
}
