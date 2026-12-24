import { html, PRODUCT, type Cases } from '../cases.ts'

const tab = (key: string, label: string, content: string) => ({ key, label, content: html(`<div class="ispa-store__rte rte">${content}</div>`) })
const own = [tab('1', 'Delivery', '<p>Write here how long an order takes.</p>'), tab('2', 'Returns', '<p>Write here how a buyer returns an order.</p>')]
export default {
  basic: { shop: { product: PRODUCT }, same: [['ITabs', { label: 'About the product', items: [tab('0', 'Description', PRODUCT.description), ...own] }]] },
  pages: {
    settings: { show_description: false, title_1: '', page_2: { content: '<p>Thirty days.</p>' }, title_3: 'Care', text_3: '<p>Wash at 30 °C.</p>' },
    same: [['ITabs', { label: 'About the product', items: [tab('2', 'Returns', '<p>Thirty days.</p>'), tab('3', 'Care', '<p>Wash at 30 °C.</p>')] }]],
  },
  nothing: { settings: { title_1: '', title_2: '' }, empty: true },
} satisfies Cases
