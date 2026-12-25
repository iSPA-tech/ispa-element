import type { Cases } from '../cases.ts'

// The store of the tests is in UTC.
const END = Date.UTC(2027, 1, 1, 23, 59)
export default {
  basic: {
    settings: { end: '2027-02-01 23:59' },
    same: [['ICountdown', { to: String(END), label: 'The sale ends in', locale: 'en', children: '2027-02-01 23:59' }]],
  },
  flip: {
    settings: { end: '2027-02-01 23:59', look: 'flip', show_date: false, center: true },
    same: [['ICountdown', { to: String(END), label: 'The sale ends in', locale: 'en', look: 'flip', showDate: false, children: '2027-02-01 23:59' }]],
  },
  past: { settings: { end: '2024-02-01 23:59' } },
  vietnamese: { settings: { end: '2027-02-01 23:59' }, locale: 'vi' },
  'no-date': { empty: true },
  'no-date-in-the-editor': { shop: { request: { design_mode: true, locale: { iso_code: 'en' } } }, same: [['IAlert', { variant: 'warning', children: 'Write the date of the end in the settings of this block, for example 2027-01-31 23:59.' }]] },
} satisfies Cases
