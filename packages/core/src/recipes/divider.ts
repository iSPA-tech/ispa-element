import type { Recipe } from './types.ts'

/**
 * The block is the line itself. A dashed line is a value of its own: a border width and a border style have to sit in one class to be
 * compiled. `border-0` first: without a reset, a style alone would draw the other three sides as well.
 */
export const dividerRecipe: Recipe = {
  block: 'ispa-divider',
  root: '',
  parts: {
    text: { base: '' },
  },
  variants: {
    look: {
      rule: 'my-6 border-0 border-t border-solid border-border',
      'rule-dashed': 'my-6 border-0 border-t border-border border-dashed',
      upright: 'mx-2 inline-block h-[0.9em] border-0 border-l border-solid border-border align-middle',
      'upright-dashed': 'mx-2 inline-block h-[0.9em] border-0 border-l border-border align-middle border-dashed',
      // With text, the two lines are the pseudo-elements beside it.
      labelled: 'my-4 flex items-center gap-4 text-base font-medium text-ink before:border-0 before:border-t before:border-solid before:border-border after:border-0 after:border-t after:border-solid after:border-border',
      'labelled-dashed': 'my-4 flex items-center gap-4 text-base font-medium text-ink before:border-0 before:border-t before:border-border after:border-0 after:border-t after:border-border before:border-dashed after:border-dashed',
    },
    // Where the text sits: the side next to it is short, the other takes the rest.
    orientation: {
      left: 'before:w-[5%] before:flex-none after:flex-1',
      center: 'before:flex-1 after:flex-1',
      right: 'before:flex-1 after:w-[5%] after:flex-none',
    },
  },
  defaults: { look: 'rule', orientation: 'center' },
}
