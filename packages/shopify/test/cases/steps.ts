import type { Cases } from '../cases.ts'

export default {
  // Every step looks like the one that is worked on, and none is announced as that.
  basic: {},
  two: { settings: { title: '', title_1: 'Size', text_1: 'Measure a shirt & a sleeve\nthat fit you.', title_2: '', title_3: 'Order' } },
  nothing: { settings: { title_1: '', title_2: '', title_3: '' }, empty: true },
} satisfies Cases
