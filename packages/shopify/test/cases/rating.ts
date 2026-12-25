import { PRODUCT, type Cases } from '../cases.ts'

// Shopify gives the numbers of a rating as text.
const rated = (rating: string, count: number, scale_max = '5.0') => ({ ...PRODUCT, metafields: { reviews: { rating: { value: { rating, scale_min: '1.0', scale_max } }, rating_count: { value: count } } } })
export default {
  basic: { shop: { product: rated('4.6', 128) }, same: [['IRate', { value: 4.6, allowHalf: true, disabled: true }]] },
  one: { settings: { product: rated('8.0', 1, '10.0'), center: true }, same: [['IRate', { value: 8, count: 10, allowHalf: true, disabled: true }]] },
  editor: { shop: { product: PRODUCT, request: { design_mode: true } }, same: [['IAlert', { variant: 'info', children: 'This product has no reviews yet. The stars show when your review app has saved its first rating.' }]] },
  'no-reviews': { shop: { product: PRODUCT }, empty: true },
} satisfies Cases
