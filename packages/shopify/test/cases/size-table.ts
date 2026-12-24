import type { Cases } from '../cases.ts'

const table = (size: string, heads: string[], rows: string[][]) =>
  ['ITable', { size, pagination: false, columns: heads.map((title, i) => ({ title, dataIndex: String(i) })), dataSource: rows.map((row, key) => ({ key, ...row })) }] as [string, Record<string, unknown>]
const heads = ['Size', 'Chest', 'Waist']
export default {
  basic: { same: [table('middle', heads, [['S', '88–92 cm', '74–78 cm'], ['M', '93–97 cm', '79–83 cm'], ['L', '98–102 cm', '84–88 cm']])] },
  uneven: {
    settings: { title: '', rows: 'Size | EU | US & CA\n\nS | 46\nM | 48 | 38 | 1\n', height: 'small', text: '<p>Measured on the body.</p>' },
    same: [table('small', ['Size', 'EU', 'US & CA'], [['S', '46', ''], ['M', '48', '38']])],
  },
  nothing: { settings: { rows: 'Size | EU' }, empty: true },
} satisfies Cases
