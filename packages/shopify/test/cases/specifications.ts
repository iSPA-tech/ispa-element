import { PRODUCT, type Cases } from '../cases.ts'

const lines = [{ label: 'Material', value: 'Cotton' }, { label: 'Care', value: 'Machine wash at 30 °C' }]
export default {
  basic: {
    shop: { product: PRODUCT },
    same: [['IDescriptions', { bordered: true, column: 1, items: [...lines, { label: 'Brand', value: 'Hoa Lu' }, { label: 'Type', value: 'Shirts' }] }]],
  },
  columns: {
    settings: { product: PRODUCT, columns: 2, show_sku: true },
    same: [['IDescriptions', { bordered: true, column: 2, items: [...lines, { label: 'Brand', value: 'Hoa Lu' }, { label: 'Type', value: 'Shirts' }, { label: 'SKU', value: 'LS-01-M' }] }]],
  },
  time: {
    settings: { lines: 'Opens: 8:30\nNot a fact\nCloses: 21:00', columns: 3 },
    same: [['IDescriptions', { bordered: true, column: 3, items: [{ label: 'Opens', value: '8:30' }, { label: 'Closes', value: '21:00' }] }]],
  },
  nothing: { settings: { lines: '' }, empty: true },
} satisfies Cases
