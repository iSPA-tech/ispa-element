<!--
  What it does: Table of records from a list of columns, with sorting, row selection, pages, a loading ring and an empty state.
  Docs: https://element.ispa.tech/components/table
-->
<script module lang="ts">
  import type { NamePath, SortOrder } from '@ispa-tech/element-core'
  import type { Snippet } from 'svelte'

  export interface ITableColumn {
    /** Left out, `dataIndex` names the column. */
    key?: string
    title?: string | Snippet
    /** The field of the record, or the path to it. */
    dataIndex?: NamePath
    align?: 'left' | 'center' | 'right'
    width?: number | string
    /** One line, cut with an ellipsis. */
    ellipsis?: boolean
    /** A function sorts the rows here; `true` only reports, for a server that sorts. */
    sorter?: boolean | ((a: any, b: any) => number)
  }
  export interface ITableSorter {
    columnKey?: string
    field?: NamePath
    order: SortOrder
  }
</script>

<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/table.css'
  import { bemClasses, cellValue, nextSortOrder, pageRecords, rowKeyOf, sortRecords, tableRecipe, type RowKey } from '@ispa-tech/element-core'
  import { onMount, type ComponentProps } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'
  import ICheckbox from './i-checkbox.svelte'
  import IPagination from './i-pagination.svelte'
  import ISpin from './i-spin.svelte'

  type Key = string | number
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange' | 'onselect'> {
    columns: ITableColumn[]
    dataSource?: any[]
    /** A field of the record, or a function. */
    rowKey?: RowKey<any>
    /** `large`, `middle` or `small`. */
    size?: string
    loading?: boolean
    /** A column of checkboxes. A box has the key of its row as its value, and `name` when it is given. */
    selectable?: boolean
    name?: string
    /** The keys of the chosen rows. */
    selected?: Key[]
    onselect?: (keys: Key[], rows: any[]) => void
    /** What a screen reader says for the box of a row. */
    rowLabel?: (row: any) => string
    /** The column the rows are in the order of. */
    sort?: { columnKey?: string; order: SortOrder }
    /** `false` shows every row. A `total` above the number of records means that the records are one page of a server. */
    pagination?: false | Omit<ComponentProps<typeof IPagination>, 'current' | 'pageSize' | 'onchange'>
    current?: number
    pageSize?: number
    /** The page, the page size or the order changed. */
    onchange?: (pagination: { current: number; pageSize: number; total: number }, filters: Record<string, never>, sorter: ITableSorter) => void
    emptyText?: string | Snippet
    /** A cell with markup. It draws every cell, so it writes the plain value of the others. */
    cell?: Snippet<[any, ITableColumn, unknown]>
  }
  let {
    columns, dataSource = [], rowKey = 'key', size, loading, selectable = false, name, selected = $bindable([]), onselect, rowLabel, sort = $bindable({ order: null }), pagination,
    current = $bindable(1), pageSize = $bindable(10), onchange, emptyText, cell, class: className, ...rest
  }: Props = $props()
  const text = getTexts()
  // The server writes no row as chosen or not: the boxes say it until the page runs.
  let mounted = $state(false)
  onMount(() => void (mounted = true))

  const keyOf = (column: ITableColumn, index: number) => column.key ?? (column.dataIndex === undefined ? String(index) : String(column.dataIndex))
  const plain = (value: unknown) => (value === null || value === undefined || typeof value === 'object' ? '' : String(value))
  // A row without the key field is known by its place in the data.
  const keys = $derived(new Map(dataSource.map((record, index) => [record, rowKeyOf(record, index, rowKey)])))
  const sorter = $derived(columns.find((column, i) => keyOf(column, i) === sort.columnKey)?.sorter)
  const sorted = $derived(sortRecords(dataSource, typeof sorter === 'function' ? sorter : undefined, sort.order))
  const given = $derived(pagination || {})
  const total = $derived(given.total ?? dataSource.length)
  const page = $derived(Math.min(current, Math.max(1, Math.ceil(total / pageSize))))
  const rows = $derived(pageRecords(sorted, pagination === false ? false : { current: page, pageSize, total: given.total }))
  const pageKeys = $derived(rows.map((record) => keys.get(record)!))
  const marked = $derived(pageKeys.filter((key) => selected.includes(key)).length)

  function select(next: Key[]) {
    selected = next
    onselect?.(next, dataSource.filter((record) => next.includes(keys.get(record)!)))
  }
  function report(to: number, per: number) {
    const at = columns.findIndex((column, i) => keyOf(column, i) === sort.columnKey)
    onchange?.({ current: to, pageSize: per, total }, {}, { columnKey: sort.columnKey, field: columns[at]?.dataIndex, order: sort.order })
  }
  function toggleSort(columnKey: string) {
    sort = { columnKey, order: nextSortOrder(sort.columnKey === columnKey ? sort.order : null) }
    report(page, pageSize)
  }

  const orderOf = (column: ITableColumn, index: number) => (sort.columnKey === keyOf(column, index) ? sort.order : null)
  const look = (column?: ITableColumn, ordered = false) =>
    bemClasses(tableRecipe, { size, sorted: ordered, center: column?.align === 'center', end: column?.align === 'right', clip: column?.ellipsis }).parts
  // The root has no size of its own to style: the cells take it.
  const { root, parts } = bemClasses(tableRecipe)
  const choice = $derived(bemClasses(tableRecipe, { size, choice: true }).parts)
  const sized = $derived(columns.some((column) => column.width !== undefined))
  const arrows = [
    ['sorter-up', 'M858.9 689L530.5 308.2c-9.4-10.9-27.5-10.9-37 0L165.1 689c-12.2 14.2-1.2 35 18.5 35h656.8c19.7 0 30.7-20.8 18.5-35z'],
    ['sorter-down', 'M840.4 300H183.6c-19.7 0-30.7 20.8-18.5 35l328.4 380.8c9.4 10.9 27.5 10.9 37 0L858.9 335c12.2-14.2 1.2-35-18.5-35z'],
  ] as const
</script>

{#snippet part(content: string | Snippet | undefined)}{#if typeof content === 'string'}{content}{:else}{@render content?.()}{/if}{/snippet}

{#snippet table()}
  <div {...rest} class={[root, className]}>
    <table class={parts.table}>
      {#if sized}
        <colgroup>
          {#if selectable}<col />{/if}
          {#each columns as column}<col style={column.width === undefined ? undefined : `width: ${typeof column.width === 'number' ? `${column.width}px` : column.width}`} />{/each}
        </colgroup>
      {/if}
      <thead>
        <tr>
          {#if selectable}
            <th class={choice.head} scope="col">
              <ICheckbox
                aria-label={text('ispa.table.selectAll', 'Select all')}
                disabled={!pageKeys.length}
                bind:checked={() => pageKeys.length > 0 && marked === pageKeys.length, (on) => select(on ? [...new Set([...selected, ...pageKeys])] : selected.filter((key) => !pageKeys.includes(key)))}
                bind:indeterminate={() => marked > 0 && marked < pageKeys.length, () => {}}
              />
            </th>
          {/if}
          {#each columns as column, i (keyOf(column, i))}
            {const order = $derived(orderOf(column, i))}
            <th class={look(column, order !== null).head} scope="col" aria-sort={column.sorter ? (order === 'ascend' ? 'ascending' : order === 'descend' ? 'descending' : 'none') : undefined}>
              {#if column.sorter}
                <button type="button" class={parts.sort} onclick={() => toggleSort(keyOf(column, i))}>
                  <span class={parts['sort-text']} style={column.align ? `text-align: ${column.align === 'right' ? 'end' : column.align}` : undefined}>{@render part(column.title)}</span>
                  <span class={parts.sorter} aria-hidden="true">
                    {#each arrows as [arrow, d]}<svg class={parts[arrow]} viewBox="0 0 1024 1024" fill="currentColor"><path {d} /></svg>{/each}
                  </span>
                </button>
              {:else}{@render part(column.title)}{/if}
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each rows as record (keys.get(record))}
          {const key = $derived(keys.get(record)!)}
          <tr class={parts.row} aria-selected={mounted && selectable ? selected.includes(key) : undefined}>
            {#if selectable}
              <td class={choice.cell}>
                <ICheckbox
                  {name}
                  value={name ? key : undefined}
                  aria-label={rowLabel?.(record) ?? text('ispa.table.selectRow', 'Select row')}
                  bind:checked={() => selected.includes(key), (on) => select(on ? [...selected, key] : selected.filter((one) => one !== key))}
                />
              </td>
            {/if}
            {#each columns as column, i (keyOf(column, i))}
              {const value = $derived(cellValue(record, column.dataIndex))}
              <td class={look(column, orderOf(column, i) !== null).cell}>{#if cell}{@render cell(record, column, value)}{:else}{plain(value)}{/if}</td>
            {/each}
          </tr>
        {/each}
        {#if !rows.length}
          <tr class={parts.row}>
            <td class={[look().cell, parts.empty]} colspan={columns.length + (selectable ? 1 : 0)}>{@render part(emptyText ?? text('ispa.table.empty', 'No data'))}</td>
          </tr>
        {/if}
      </tbody>
    </table>
  </div>
{/snippet}

{#if loading === undefined}{@render table()}{:else}<ISpin spinning={loading}>{@render table()}</ISpin>{/if}
{#if pagination !== false && total > 0}
  <IPagination
    {...given}
    style="margin-top: 16px; display: flex; justify-content: flex-end"
    bind:current={() => page, (to) => (current = to)}
    bind:pageSize
    {total}
    onchange={(to, per) => report(to, per)}
  />
{/if}
