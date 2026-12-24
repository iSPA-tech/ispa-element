import { IMAGES, type Cases } from '../cases.ts'

export default {
  basic: {},
  stars: {
    settings: { stars_1: 5, stars_2: 4, image_1: IMAGES[0], text_3: 'Good.', name_3: 'Bình', stars_3: 3 },
    same: [
      ['IRate', { value: 5, allowHalf: true, disabled: true }],
      ['IRate', { value: 4, allowHalf: true, disabled: true }],
      ['IRate', { value: 3, allowHalf: true, disabled: true }],
      ['IAvatar', { 'aria-hidden': 'true', children: 'B' }],
    ],
  },
  nothing: { settings: { text_1: '', text_2: '' }, empty: true },
} satisfies Cases
