import { cssLength } from './modal-dialog.ts'

/** The widths of the box of a table: 576, 768, 992 and 1200 pixels, as the screens of the components. */
export type TableStack = 'sm' | 'md' | 'lg' | 'xl'
export type TableFold = 'md' | 'lg' | 'xl'
const STACKS: readonly unknown[] = ['sm', 'md', 'lg', 'xl']
const FOLDS: readonly TableFold[] = ['md', 'lg', 'xl']

/** `true`, or an empty attribute in markup, is `sm`. An unknown size is none. */
export const tableStack = (asked: unknown): TableStack | undefined => (asked === true || asked === '' ? 'sm' : STACKS.includes(asked) ? (asked as TableStack) : undefined)
export const tableFold = (asked: unknown): TableFold | undefined => FOLDS.find((size) => size === asked)
/** The widest size at which a column folds, or none. */
export const widestFold = (columns: ReadonlyArray<{ fold?: unknown }>): TableFold | undefined => [...FOLDS].reverse().find((size) => columns.some((column) => column.fold === size))

/** What names the value of a column when its header is not above it: `label`, else a title that is text. `false` is no label. */
export function tableLabel(column: { label?: unknown; title?: unknown }): string | undefined {
  if (column.label === false) return undefined
  const text = column.label ?? column.title
  return typeof text === 'string' || typeof text === 'number' ? String(text) || undefined : undefined
}

export interface FittedColumn {
  width?: number | string
  ellipsis?: boolean
  fold?: unknown
}
/**
 * The tracks of the columns that stay below each size, as variables of the table. `start` holds the widths of the cells before the first column.
 * A column with a width is never wider than that; the others share the rest, and so do all when each one has a width.
 */
export function tableTracks(columns: readonly FittedColumn[], start: readonly string[] = []): Record<string, string> {
  const out: Record<string, string> = {}
  FOLDS.forEach((size, at) => {
    const staying = columns.filter((column) => !FOLDS.slice(at).includes(column.fold as TableFold))
    const open = staying.some((column) => column.width === undefined)
    const tracks = staying.map((column) => `minmax(${column.ellipsis ? '0' : 'min-content'}, ${column.width !== undefined && open ? cssLength(column.width) : 'auto'})`)
    out[`--ispa-table-${size}`] = [...start, ...tracks].join(' ')
  })
  return out
}
