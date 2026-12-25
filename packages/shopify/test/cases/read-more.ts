import { html, PRODUCT, type Cases } from '../cases.ts'

const long = Array.from({ length: 6 }, () => '<p>The linen is woven in small lots, washed twice and cut by hand. Each shirt is a little different, and gets softer with every wash that it goes through.</p>').join('')
const inside = (text: string) => html(`<div class="ispa-store__rte rte">${text}</div>`)
export default {
  basic: { settings: { title: 'About the linen', text: long }, same: [['IReadMore', { lines: 4, children: inside(long) }]] },
  short: { shop: { product: PRODUCT }, settings: { rows: 6 }, same: [['IReadMore', { lines: 6, children: inside(PRODUCT.description) }]] },
  nothing: { empty: true },
} satisfies Cases
