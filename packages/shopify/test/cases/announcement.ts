import { html, type Cases } from '../cases.ts'

export default {
  basic: { same: [['IAlert', { variant: 'info', dismissible: true, children: html('Orders placed before noon ship the same day.') }]] },
  title: {
    settings: { title: 'The store is closed on Monday', tone: 'warning', text: 'Orders go out on <strong>Tuesday</strong>.', link: '/pages/shipping', link_label: 'More about shipping', dismissible: false },
    same: [['IAlert', { variant: 'warning', title: 'The store is closed on Monday', children: html('Orders go out on <strong>Tuesday</strong>. <a class="ispa-store__link" href="/pages/shipping">More about shipping</a>') }]],
  },
  vietnamese: { locale: 'vi' },
  nothing: { settings: { text: '' }, empty: true },
} satisfies Cases
