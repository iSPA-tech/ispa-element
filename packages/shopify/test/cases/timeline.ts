import { html, type Cases } from '../cases.ts'

const event = (title: string, text: string) => html(`<div class="ispa-store__name">${title}</div><div class="ispa-store__rte rte">${text}</div>`)
export default {
  basic: {
    same: [
      ['ITimelineItem', { children: event('Today', '<p>You place the order.</p>') }],
      ['ITimelineItem', { children: event('The next working day', '<p>We pack it and give it to the carrier.</p>') }],
      ['ITimelineItem', { children: event('Two to four days later', '<p>It is at your door.</p>') }],
    ],
  },
  green: { settings: { title: '', tone: 'green' }, same: [['ITimelineItem', { color: 'green', children: event('Today', '<p>You place the order.</p>') }]] },
  nothing: { settings: { title_1: '', text_1: '', title_2: '', text_2: '', title_3: '', text_3: '' }, empty: true },
} satisfies Cases
