import type { Recipe } from './types.ts'

export const timelineRecipe: Recipe = {
  block: 'ispa-timeline',
  root: 'm-0 list-none p-0',
  parts: {},
  variants: {},
  defaults: {},
}

const dot = (utilities: string, ink = '') => ({ parts: { dot: utilities, ...(ink && { icon: ink }) } })

export const timelineItemRecipe: Recipe = {
  block: 'ispa-timeline-item',
  root: 'relative m-0 list-none pb-5 pl-6 text-sm text-ink last:pb-0',
  parts: {
    // The line runs from the dot to the next item, and is left out after the last (see `nested`).
    line: { base: 'absolute top-4 -bottom-1.5 left-1 w-0.5 bg-border' },
    // Set from the scroll through --fill; full by default, so a page without the switch or without JS shows the whole line.
    'line-fill': { base: 'absolute inset-0 origin-top scale-y-(--fill) bg-primary-mark [--fill:1]' },
    dot: { base: 'absolute top-1.5 left-0 size-2.5 rounded-full ring-2 ring-surface' },
    // Covers the dot, so a state has a shape as well as a colour.
    icon: { base: 'absolute top-0.5 -left-[3px] grid size-4 place-items-center rounded-full bg-surface *:size-4' },
    label: { base: 'sr-only' },
  },
  variants: {
    color: {
      // Named colours stay the colour they name; the status names below follow the tokens.
      blue: dot('bg-blue-500', 'text-blue-500'),
      green: dot('bg-green-500', 'text-green-500'),
      red: dot('bg-red-500', 'text-red-500'),
      gray: dot('bg-ink-faint', 'text-ink-faint'),
      processing: dot('bg-info-mark', 'text-info-mark'),
      success: dot('bg-success-mark', 'text-success-mark'),
      warning: dot('bg-warning-mark', 'text-warning-mark'),
      error: dot('bg-danger-mark', 'text-danger-mark'),
      info: dot('bg-info-mark', 'text-info-mark'),
      danger: dot('bg-danger-mark', 'text-danger-mark'),
    },
  },
  defaults: { color: 'blue' },
  // Inside a timeline with `progress` the dot is grey until its item is lit, then the brand colour. No colour variant is used then.
  flags: { progress: dot('bg-base-300 transition-colors duration-base motion-reduce:transition-none') },
  // Both look at the parent only, so a timeline inside an item keeps its own lines and states.
  nested: [
    { parent: ':last-child', part: 'line', apply: 'hidden', utility: '[:last-child>&]:hidden' },
    { parent: '[data-state=lit]', part: 'dot', apply: 'bg-primary-mark', utility: '[[data-state=lit]>&]:bg-primary-mark', flag: 'progress' },
  ],
}
