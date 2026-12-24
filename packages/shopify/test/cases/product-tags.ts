import { PRODUCT, type Cases } from '../cases.ts'

export default {
  basic: { shop: { product: PRODUCT }, same: [['ITag', { children: 'linen' }], ['ITag', { children: 'summer' }], ['ITag', { children: 'New in' }]] },
  skipped: {
    settings: { product: { ...PRODUCT, tags: ['erp:77', 'linen', 'Feed-Google'] }, title: 'More like this', linked: false, skip: 'ERP:\nfeed-\n' },
    same: [['ITag', { children: 'linen' }]],
  },
  nothing: { settings: { product: { ...PRODUCT, tags: [] } }, empty: true },
} satisfies Cases
