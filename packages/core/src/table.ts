import { createTable, getCoreRowModel, getSortedRowModel, type Row, type TableOptionsResolved } from '@tanstack/table-core'
import { getValue, toNamePath, type NamePath } from './validate.ts'

/** The sort orders. */
export type SortOrder = 'ascend' | 'descend' | null

/** A row key: a field of the record, or a function of the record and its index. */
export type RowKey<T> = string | ((record: T, index: number) => string | number)

/** The key of a record. A record without the field gets `fallback`: its position, which the caller makes unique in the whole table. */
export function rowKeyOf<T>(record: T, index: number, rowKey: RowKey<T> = 'key', fallback: string | number = index): string | number {
  if (typeof rowKey === 'function') return rowKey(record, index)
  const value = getValue(record, toNamePath(rowKey))
  return value === undefined || value === null ? fallback : (value as string | number)
}

/** The value a column shows: the record's field at `dataIndex` (a key or a path). */
export const cellValue = (record: unknown, dataIndex: NamePath | undefined): unknown =>
  dataIndex === undefined ? undefined : getValue(record, toNamePath(dataIndex))

/**
 * Sort records with a column's compare function, through @tanstack/table-core's sorted row model. A column whose
 * `sorter` is `true` sorts on the server: the records come back in the order given.
 */
export function sortRecords<T>(records: T[], compare: ((a: T, b: T) => number) | undefined, order: SortOrder): T[] {
  if (!compare || !order) return records
  const options: TableOptionsResolved<T> = {
    data: records,
    columns: [{ id: 'sort', accessorFn: (record) => record, sortingFn: (a: Row<T>, b: Row<T>) => compare(a.original, b.original), enableSorting: true }],
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: { sorting: [{ id: 'sort', desc: order === 'descend' }] },
    onStateChange: () => {},
    renderFallbackValue: null,
  }
  const table = createTable(options)
  // tanstack sorts descending by inverting the compare and keeps equal rows in their order.
  return table.getSortedRowModel().rows.map((row) => row.original)
}

export type PageState = { current: number; pageSize: number; total?: number }

/**
 * The records of the current page, as the 0.x table cuts them: with a `total` above the number of records
 * (a server page), the records are the page as they are unless there are more than a page of them; otherwise the
 * page is cut from the records.
 */
export function pageRecords<T>(records: T[], page: PageState | false): T[] {
  if (!page || !page.pageSize) return records
  const { current, pageSize } = page
  const total = page.total ?? records.length
  const start = (current - 1) * pageSize
  if (records.length < total) return records.length > pageSize ? records.slice(start, start + pageSize) : records
  return records.slice(start, start + pageSize)
}

/** The next sort order of a column header click: ascend, descend, then none (the default directions). */
export function nextSortOrder(current: SortOrder, directions: SortOrder[] = ['ascend', 'descend']): SortOrder {
  const cycle = [...directions, null]
  return cycle[(cycle.indexOf(current) + 1) % cycle.length] ?? null
}
