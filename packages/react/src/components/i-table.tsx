'use client'

/*
 * What it does: Table of records from a list of columns, with sorting, row selection, pages, a loading ring and an empty state.
 * Needs: from @ispa-tech/element-css: table.css, checkbox.css, pagination.css, select.css, spin.css, empty.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/table
 */
import {
  bemClasses, cellValue, nextSortOrder, pageRecords, rowKeyOf, sortRecords, tableFold, tableLabel, tableRecipe, tableStack, tableTracks, widestFold,
  type NamePath, type RowKey, type SortOrder, type TableFold, type TableStack,
} from '@ispa-tech/element-core'
import { useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { FieldContext } from '../field'
import { ICheckbox } from './i-checkbox'
import { IEmpty } from './i-empty'
import { IPagination, type IPaginationProps } from './i-pagination'
import { ISpin } from './i-spin'

export interface ITableColumn<Row> {
  /** Left out, `dataIndex` names the column. */
  key?: string
  title?: ReactNode
  /** The field of the record, or the path to it. */
  dataIndex?: NamePath
  render?: (value: unknown, record: Row, index: number) => ReactNode
  align?: 'left' | 'center' | 'right'
  width?: number | string
  /** One line, cut with an ellipsis. */
  ellipsis?: boolean
  /** A function sorts the rows here; `true` only reports, for a server that sorts. */
  sorter?: boolean | ((a: Row, b: Row) => number)
  /**
   * The order of the column, kept by the page: a press on the header only calls `onChange` of the table. `null` is no order.
   * One sortable column with this prop, whatever its value, makes the order of the whole table the page's.
   */
  sortOrder?: SortOrder
  /** The order at the start, when the table keeps it. The first column that has one counts. */
  defaultSortOrder?: SortOrder
  /** Below this width of the box of the table (768 or 992px) the cell leaves its column and stands under the row, with its label. */
  fold?: TableFold
  /** Names the value in a stacked or folded cell. Left out, a `title` that is text; `false` gives the cell the whole line. */
  label?: string | false
}

export interface ITableSorter {
  columnKey?: string
  field?: NamePath
  order: SortOrder
}

export interface ITableProps<Row> extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  columns: Array<ITableColumn<Row>>
  dataSource?: Row[]
  /** A field of the record, or a function. */
  rowKey?: RowKey<Row>
  /** `large`, `middle` or `small`. */
  size?: string
  loading?: boolean
  rowSelection?: {
    /** Left out, the table keeps the choice. */
    selectedRowKeys?: Array<string | number>
    onChange?: (keys: Array<string | number>, rows: Row[]) => void
  }
  /** `false` shows every row. A `total` above the number of records means that the records are one page of a server. */
  pagination?: false | IPaginationProps
  onChange?: (pagination: { current: number; pageSize: number; total: number }, filters: Record<string, never>, sorter: ITableSorter) => void
  emptyText?: ReactNode
  /** The name of the table for a screen reader. */
  caption?: ReactNode
  /** Below this width of its own box (576, 768 or 992px) the table shows every record as a block of labels and values. `true` is `sm`. */
  stack?: boolean | TableStack
}

const keyOf = <Row,>(column: ITableColumn<Row>, index: number) => column.key ?? (column.dataIndex === undefined ? String(index) : String(column.dataIndex))
type Sort = { key: string; order: SortOrder }
/** The first sortable column with an order in this field. */
function sortOf<Row>(columns: Array<ITableColumn<Row>>, field: 'sortOrder' | 'defaultSortOrder'): Sort {
  const at = columns.findIndex((column) => column.sorter && column[field])
  return at < 0 ? { key: '', order: null } : { key: keyOf(columns[at]!, at), order: columns[at]![field]! }
}
const text = (value: unknown) => (value === null || value === undefined || typeof value === 'object' ? null : String(value))

export function ITable<Row>({
  columns, dataSource = [], rowKey = 'key', size, loading = false, rowSelection, pagination, onChange, emptyText, caption, stack, className, ...rest
}: ITableProps<Row>) {
  const { t } = useIspaConfig()
  const [ownSort, setOwnSort] = useState(() => sortOf(columns, 'defaultSortOrder'))
  const sort = columns.some((column) => column.sorter && 'sortOrder' in column) ? sortOf(columns, 'sortOrder') : ownSort
  const given = pagination || {}
  const [ownPage, setOwnPage] = useState(given.defaultCurrent ?? 1)
  const [ownSize, setOwnSize] = useState(given.defaultPageSize ?? 10)
  const [ownChosen, setOwnChosen] = useState<Array<string | number>>([])

  // A row without the key field is known by its place in the data.
  const keys = new Map(dataSource.map((record, index) => [record, rowKeyOf(record, index, rowKey)]))
  const sorter = columns.find((column, i) => keyOf(column, i) === sort.key)?.sorter
  const sorted = sortRecords(dataSource, typeof sorter === 'function' ? sorter : undefined, sort.order)
  const total = given.total ?? dataSource.length
  const pageSize = given.pageSize ?? ownSize
  const current = Math.min(given.current ?? ownPage, Math.max(1, Math.ceil(total / pageSize)))
  const rows = pageRecords(sorted, pagination === false ? false : { current, pageSize, total: given.total })

  const chosen = rowSelection?.selectedRowKeys ?? ownChosen
  const pageKeys = rows.map((record) => keys.get(record)!)
  const marked = pageKeys.filter((key) => chosen.includes(key)).length
  function select(next: Array<string | number>) {
    setOwnChosen(next)
    rowSelection?.onChange?.(next, dataSource.filter((record) => next.includes(keys.get(record)!)))
  }

  function report(page: number, per: number, next = sort) {
    const at = columns.findIndex((column, i) => keyOf(column, i) === next.key)
    onChange?.({ current: page, pageSize: per, total }, {}, { columnKey: next.key || undefined, field: columns[at]?.dataIndex, order: next.order })
  }
  function toggleSort(key: string) {
    const next = { key, order: nextSortOrder(sort.key === key ? sort.order : null) }
    setOwnSort(next)
    // A new order is read from its top: a sort from a later page goes back to page 1 and says so. A page that keeps `current` itself decides.
    if (pagination !== false && current > 1) {
      setOwnPage(1)
      given.onChange?.(1, pageSize)
      return report(1, pageSize, next)
    }
    report(current, pageSize, next)
  }

  // The first column that has a field names the row, so that no two checkboxes of a list say the same.
  const nameField = columns.find((column) => column.dataIndex !== undefined)?.dataIndex
  function rowName(record: Row) {
    const label = t('ispa.table.selectRow', 'Select row')
    const value = cellValue(record, nameField)
    const name = typeof value === 'string' || typeof value === 'number' ? String(value).trim() : ''
    return name ? `${label}: ${name}` : label
  }

  // Only the display of the cells changes with the width of the box, in CSS: every cell is there once, whatever the width.
  const stackAt = tableStack(stack)
  const foldAt = widestFold(columns)
  const fits = stackAt !== undefined || foldAt !== undefined
  /** The flags of one element: its look in a stacked record and in a folded row. */
  const fit = (stacked = 'stack', folded = 'fold') => ({ [stacked]: stackAt !== undefined, [folded]: foldAt !== undefined })
  const fitColumn = (column: ITableColumn<Row>, stacked: string, named: boolean) => {
    const fold = foldAt && tableFold(column.fold)
    return { ...fit(stacked), ...(fold && { [`fold-${fold}${named ? '-label' : ''}`]: true }) }
  }
  /** The first column names the record, so it has no label unless it is given one. */
  const labelOf = (column: ITableColumn<Row>, i: number) => (!fits || (i === 0 && !column.label) ? undefined : tableLabel(column))
  /** What is no longer drawn as a table keeps its meaning only when the roles are written. */
  const role = (name: string) => (fits ? name : undefined)

  const look = (column?: ITableColumn<Row>, sortedColumn = false, flags: Record<string, boolean> = {}) =>
    bemClasses(tableRecipe, {
      ...flags,
      size,
      sorted: sortedColumn,
      center: column?.align === 'center',
      end: column?.align === 'right',
      clip: column?.ellipsis,
    }).parts
  const { root, parts } = bemClasses(tableRecipe, {
    size,
    ...(fits && { [size === 'small' || size === 'middle' ? 'fit-middle' : 'fit-large']: true, 'fit-choice': !!rowSelection }),
    ...(stackAt && { [`stacks-${stackAt}`]: true }),
    ...(foldAt && { [`folds-${foldAt}`]: true }),
    ...fit(),
  })
  const plain = bemClasses(tableRecipe, { size }).parts
  const choice = bemClasses(tableRecipe, { size, choice: true, ...fit('stack-choice') }).parts
  const full = bemClasses(tableRecipe, { size, ...fit('stack-full', 'fold-full') }).parts
  const quiet = !rowSelection && !columns.some((column) => column.sorter)
  // A name on these stands for a rule only in a table that fits its box.
  const own = (part: string) => (fits ? parts[part] : undefined)
  const arrow = (className: string | undefined, d: string) => (
    <svg className={className} viewBox="0 0 1024 1024" fill="currentColor">
      <path d={d} />
    </svg>
  )

  return (
    <FieldContext.Provider value={null}>
      <div {...rest} className={className} data-size={size ?? 'large'}>
        <ISpin spinning={loading}>
          <div className={root} data-part="container">
            <table className={parts.table} role={role('table')} style={foldAt && (tableTracks(columns, rowSelection ? ['55px'] : []) as CSSProperties)}>
              {caption !== undefined && <caption className={plain.caption}>{caption}</caption>}
              <colgroup className={own('columns')}>
                {rowSelection && <col />}
                {columns.map((column, i) => (
                  <col key={keyOf(column, i)} style={{ width: column.width }} />
                ))}
              </colgroup>
              <thead className={fits ? (quiet ? cx(parts.thead, stackAt && 'ispa-table__thead--stack-quiet') : parts.thead) : undefined} role={role('rowgroup')}>
                <tr className={own('head-row')} role={role('row')}>
                  {rowSelection && (
                    <th className={choice.head} scope="col" role={role('columnheader')}>
                      <ICheckbox
                        style={{ verticalAlign: 'middle' }}
                        aria-label={t('ispa.table.selectAll', 'Select all')}
                        disabled={!pageKeys.length}
                        checked={pageKeys.length > 0 && marked === pageKeys.length}
                        indeterminate={marked > 0 && marked < pageKeys.length}
                        onChange={(event) => select(event.target.checked ? [...new Set([...chosen, ...pageKeys])] : chosen.filter((key) => !pageKeys.includes(key)))}
                      />
                    </th>
                  )}
                  {columns.map((column, i) => {
                    const key = keyOf(column, i)
                    const order = sort.key === key ? sort.order : null
                    const head = look(column, order !== null, fitColumn(column, column.sorter ? 'stack-sort' : 'stack', !!column.sorter)).head
                    return (
                      <th key={key} className={head} scope="col" role={role('columnheader')} aria-sort={column.sorter ? (order === 'ascend' ? 'ascending' : order === 'descend' ? 'descending' : 'none') : undefined}>
                        {column.sorter ? (
                          <button type="button" className={parts.sort} onClick={() => toggleSort(key)}>
                            <span className={parts['sort-text']} style={column.align ? { textAlign: column.align === 'right' ? 'end' : column.align } : undefined}>
                              {column.title}
                            </span>
                            <span className={parts.sorter} aria-hidden="true">
                              {arrow(parts['sorter-up'], 'M858.9 689L530.5 308.2c-9.4-10.9-27.5-10.9-37 0L165.1 689c-12.2 14.2-1.2 35 18.5 35h656.8c19.7 0 30.7-20.8 18.5-35z')}
                              {arrow(parts['sorter-down'], 'M840.4 300H183.6c-19.7 0-30.7 20.8-18.5 35l328.4 380.8c9.4 10.9 27.5 10.9 37 0L858.9 335c12.2-14.2 1.2-35-18.5-35z')}
                            </span>
                          </button>
                        ) : (
                          column.title
                        )}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody className={own('tbody')} role={role('rowgroup')}>
                {rows.map((record, index) => {
                  const key = keys.get(record)!
                  const selected = chosen.includes(key)
                  return (
                    <tr key={key} data-row-key={key} className={parts.row} role={role('row')} aria-selected={rowSelection ? selected : undefined} data-part="row">
                      {rowSelection && (
                        <td className={choice.cell} role={role('cell')}>
                          <ICheckbox
                            style={{ verticalAlign: 'middle' }}
                            aria-label={rowName(record)}
                            checked={selected}
                            onChange={(event) => select(event.target.checked ? [...chosen, key] : chosen.filter((own) => own !== key))}
                          />
                        </td>
                      )}
                      {columns.map((column, i) => {
                        const value = cellValue(record, column.dataIndex)
                        const label = labelOf(column, i)
                        const flags = fitColumn(column, label === undefined ? 'stack' : 'stack-label', label !== undefined)
                        return (
                          <td key={keyOf(column, i)} className={look(column, sort.key === keyOf(column, i) && sort.order !== null, flags).cell} role={role('cell')} data-label={label}>
                            {column.render ? column.render(value, record, index) : text(value)}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
                {!rows.length && (
                  <tr className={parts.row} role={role('row')}>
                    <td role={role('cell')} className={cx(full.cell, parts.empty)} colSpan={columns.length + (rowSelection ? 1 : 0)} data-part="empty">
                      {emptyText ?? <IEmpty simple />}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </ISpin>
        {pagination !== false && total > 0 && (
          <IPagination
            {...given}
            style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end', ...given.style }}
            current={current}
            pageSize={pageSize}
            total={total}
            onChange={(page, per) => {
              setOwnPage(page)
              setOwnSize(per)
              given.onChange?.(page, per)
              report(page, per)
            }}
          />
        )}
      </div>
    </FieldContext.Provider>
  )
}
