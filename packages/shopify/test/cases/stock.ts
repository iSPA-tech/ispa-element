import { PRODUCT, type Cases } from '../cases.ts'

export default {
  basic: {
    shop: { product: PRODUCT },
    same: [
      ['IBadge', { variant: 'warning', dot: true, 'data-variant': '101', children: 'Only 3 left' }],
      ['IBadge', { variant: 'success', dot: true, hidden: true, 'data-variant': '102', children: 'In stock' }],
      ['IBadge', { variant: 'secondary', dot: true, hidden: true, 'data-variant': '103', children: 'Sold out' }],
    ],
  },
  large: { settings: { product: PRODUCT, few: 2, height: 'lg' }, same: [['IBadge', { variant: 'success', dot: true, size: 'lg', 'data-variant': '101', children: 'In stock' }]] },
  // The store goes on selling this one when it runs out, so there is no last one.
  'on-demand': { settings: { product: { ...PRODUCT, variants: [{ ...PRODUCT.variants[0], inventory_policy: 'continue' }] }, show_in_stock: false }, empty: true },
} satisfies Cases
