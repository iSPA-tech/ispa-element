import type { Recipe } from './types.ts'

export const timelineRecipe: Recipe = {
  block: 'ispa-timeline',
  root: 'm-0 list-none p-0',
  parts: {},
  variants: {},
  defaults: {},
}

const dot = (utilities: string) => ({ parts: { dot: utilities } })

export const timelineItemRecipe: Recipe = {
  block: 'ispa-timeline-item',
  root: 'relative m-0 list-none pb-5 pl-6 text-sm text-ink last:pb-0',
  parts: {
    // The line runs from the dot to the next item, and is left out after the last (see `nested`).
    line: { base: 'absolute top-4 -bottom-1.5 left-1 w-0.5 bg-border' },
    // Set from the scroll through --fill; full by default, so a page without the switch or without JS shows the whole line.
    'line-fill': { base: 'absolute inset-0 origin-top scale-y-(--fill) bg-primary [--fill:1]' },
    dot: { base: 'absolute top-1.5 left-0 size-2.5 rounded-full ring-2 ring-surface' },
  },
  variants: {
    color: {
      blue: dot('bg-blue-500'),
      green: dot('bg-green-500'),
      red: dot('bg-red-500'),
      gray: dot('bg-base-400'),
      processing: dot('bg-info'),
      success: dot('bg-success'),
      warning: dot('bg-warning'),
      error: dot('bg-danger'),
    },
  },
  defaults: { color: 'blue' },
  // Inside a timeline with `progress` the dot is grey until its item is lit, then the brand colour. No colour variant is used then.
  flags: { progress: dot('bg-base-300 transition-colors duration-base motion-reduce:transition-none') },
  // Both look at the parent only, so a timeline inside an item keeps its own lines and states.
  nested: [
    { parent: ':last-child', part: 'line', apply: 'hidden', utility: '[:last-child>&]:hidden' },
    { parent: '[data-state=lit]', part: 'dot', apply: 'bg-primary', utility: '[[data-state=lit]>&]:bg-primary', flag: 'progress' },
  ],
}
