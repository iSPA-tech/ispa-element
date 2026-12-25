import { html, type Cases } from '../cases.ts'

const link = (href: string, label: string) => html(`<a class="ispa-store__link" href="${href}">${label}</a>`)
export default {
  basic: {
    shop: { request: { origin: 'https://shop.example', path: '/products/linen-shirt' } },
    same: [['IQrCode', { value: 'https://shop.example/products/linen-shirt', size: 160, label: 'Open this page on your phone', 'data-script': '/shopify/assets/qr-code-draw.js', children: link('https://shop.example/products/linen-shirt', 'Open this page on your phone') }]],
  },
  download: { settings: { title: '', link: 'https://social.example/shop', width: 240, download: true, center: true, text: '<p>Scan the code with the camera of your phone.</p>' } },
} satisfies Cases
