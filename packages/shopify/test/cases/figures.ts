import type { Cases } from '../cases.ts'

export default {
  basic: {
    same: [
      ['IStatistic', { title: 'Days to return an order', value: '30 days' }],
      ['IStatistic', { title: 'Until an order ships', value: '24 hours' }],
      ['IStatistic', { title: 'Answers by email', value: '7 days a week' }],
    ],
  },
  center: { settings: { title: 'The store in numbers', value_4: '2,400', caption_4: 'Orders this year', center: true }, same: [['IStatistic', { title: 'Days to return an order', value: '30 days' }]] },
  nothing: { settings: { value_1: '', value_2: '', value_3: '' }, empty: true },
} satisfies Cases
