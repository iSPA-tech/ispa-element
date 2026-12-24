import { html, type Cases } from '../cases.ts'

const text = (inside: string) => html(`<div class="ispa-store__start ispa-store__rte rte">${inside}</div>`)
export default {
  basic: {
    same: [
      ['IButton', { size: 'md', commandfor: 'ispa-AbC123', command: 'show-modal', children: 'Delivery and returns' }],
      ['IModal', { title: 'Delivery and returns', width: 560, centered: true, footer: false, children: text('<p>Write here what a buyer should know.</p>') }],
    ],
  },
  side: {
    settings: { place: 'side', look: 'link', button: 'Size guide', title: '', center: true, page: { title: 'Sizes', content: '<p>Measure a shirt that fits you.</p>'.repeat(30) } },
    same: [['IDrawer', { title: 'Sizes', width: 420, children: text('<p>Measure a shirt that fits you.</p>'.repeat(30)) }]],
  },
  nothing: { settings: { text: '' }, empty: true },
} satisfies Cases
