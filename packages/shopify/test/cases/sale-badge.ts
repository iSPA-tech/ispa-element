import { PRODUCT, type Cases } from '../cases.ts'

export default {
  basic: { shop: { product: PRODUCT }, same: [['IBadge', { variant: 'danger', 'data-variant': '101', children: 'Save 25%' }]] },
  amount: { settings: { product: PRODUCT, kind: 'amount', height: 'lg' }, same: [['IBadge', { variant: 'danger', size: 'lg', 'data-variant': '101', children: 'Save $15.00' }]] },
  'sold-out': {
    shop: { product: { ...PRODUCT, selected_or_first_available_variant: PRODUCT.variants[2] } },
    settings: { kind: 'word', height: 'sm' },
    same: [['IBadge', { variant: 'danger', size: 'sm', hidden: true, 'data-variant': '101', children: 'Sale' }], ['IBadge', { variant: 'secondary', size: 'sm', 'data-variant': '103', children: 'Sold out' }]],
  },
  'full-price': { settings: { product: { ...PRODUCT, variants: [PRODUCT.variants[1]] } }, empty: true },
  'no-product': { empty: true },
} satisfies Cases
