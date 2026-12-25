import type { Cases } from '../cases.ts'

export default {
  basic: { same: [['IDivider', {}]] },
  dashed: { settings: { dashed: true }, same: [['IDivider', { dashed: true }]] },
  title: { settings: { title: 'More from this brand', place: 'left' }, same: [['IDivider', { orientation: 'left', children: 'More from this brand' }]] },
} satisfies Cases
