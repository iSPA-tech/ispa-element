import { PRODUCT, type Cases } from '../cases.ts'

const summer = { title: 'Summer', url: '/collections/summer' }
const home = { label: 'Home', href: '/' }
export default {
  basic: {
    shop: { product: { ...PRODUCT, collections: [summer] } },
    same: [['IBreadcrumb', { items: [home, { label: 'Summer', href: '/collections/summer' }, { label: 'Linen shirt' }] }]],
  },
  'without-collection': {
    settings: { show_collection: false },
    shop: { product: PRODUCT, collection: summer },
    same: [['IBreadcrumb', { items: [home, { label: 'Linen shirt' }] }]],
  },
  article: {
    shop: { blog: { title: 'News', url: '/blogs/news' }, article: { title: 'Bags & belts' } },
    same: [['IBreadcrumb', { items: [home, { label: 'News', href: '/blogs/news' }, { label: 'Bags & belts' }] }]],
  },
  collection: { shop: { collection: summer }, same: [['IBreadcrumb', { items: [home, { label: 'Summer' }] }]] },
  home: { empty: true },
} satisfies Cases
