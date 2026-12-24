import type { Cases } from '../cases.ts'

const cart = (total_price: number, iso_code = 'USD') => ({ cart: { total_price, currency: { iso_code } } })
const bar = (percent: number) => [['IProgress', { percent, showInfo: false, 'aria-label': 'Way to free shipping' }]] as [[string, Record<string, unknown>]]
export default {
  basic: { shop: cart(3200), same: bar(64) },
  reached: { shop: cart(7000), same: bar(100) },
  'another-currency': { shop: cart(3200, 'EUR'), empty: true },
} satisfies Cases
