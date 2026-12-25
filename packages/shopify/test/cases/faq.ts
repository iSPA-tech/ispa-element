import { html, type Cases } from '../cases.ts'

const answer = (text: string) => html(`<div class="ispa-store__rte rte"><p>${text}</p></div>`)
const items = [
  { key: '1', header: 'When does my order arrive?', content: answer('Write here how long an order takes.') },
  { key: '2', header: 'Can I return something?', content: answer('Write here how a buyer returns an order, and until when.') },
  { key: '3', header: 'How can I pay?', content: answer('Write here which ways to pay the store takes.') },
]
export default {
  basic: { same: [['ICollapse', { items }]] },
  accordion: { settings: { title: '', one: true, open_first: true }, same: [['ICollapse', { items, accordion: 'ispa-AbC123', open: ['1'] }]] },
  nothing: { settings: { question_1: '', question_2: '', question_3: '' }, empty: true },
} satisfies Cases
