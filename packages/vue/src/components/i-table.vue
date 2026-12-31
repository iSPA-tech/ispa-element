<!--
  What it does: A data table with a column API for sorting, row selection, expandable and tree rows, fixed columns, pagination.
  How to use it: props columns, dataSource, rowKey, pagination, loading, size, scroll, rowSelection, rowClassName, customRow, locale, showHeader, expandable, expandedRowKeys, defaultExpandedRowKeys, defaultExpandAllRows, rowExpandable, rowLabel, caption, stack; slots bodyCell, headerCell, emptyText, expandedRowRender; events change, expand, expandedRowsChange, update:expandedRowKeys.
  Footprint: fluid, height header and rows 39px small (8px padding), 47px middle (12px 8px), 55px large (16px); 32px selection column, 48px expand column; empty body 151px small (simple empty, 32px margins).
  Needs: checkbox, radio, empty, pagination, spin.
  Docs: https://element.ispa.tech/components/table
-->
<script setup lang="ts">
import {
  cellValue, nextSortOrder, pageRecords, rowKeyOf, sortRecords, TABLE_BOX, TABLE_BOX_FOLD, TABLE_BOX_STACK, TABLE_FOLD, TABLE_FOLD_COLUMN, TABLE_HEADER as HEADER_BG, TABLE_HEADER_SORTED as SORTED_HEADER_BG,
  TABLE_INSET, TABLE_LINE as LINE, TABLE_PAD, TABLE_PADDING as PADDING, TABLE_STACK, TABLE_START, tableFold, tableLabel, tableStack, tableTracks, widestFold, type SortOrder, type TableFold, type TableStack,
} from '@ispa-tech/element-core'
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, provide, ref, useId, useSlots, watch, type PropType, type VNode, type VNodeChild } from 'vue'
import { applyImportant, cssLength } from '../composables/modal-dialog'
import { useIspaConfig } from '../config'
import { useExpressiveMotion } from '../composables/expressive'
import { useScreens, type Screen } from '../containers-breakpoint'
import { isEmptyNodes } from '../containers-panels'
import { FORM_ITEM } from '../form-context'
import ICheckbox from './i-checkbox.vue'
import IEmpty from './i-empty.vue'
import IPagination from './i-pagination.vue'
import IRadio from './i-radio.vue'
import ISkeleton from './i-skeleton.vue'
import ISpin from './i-spin.vue'

defineOptions({ name: 'ITable' })

type Row = Record<string, unknown>
type Key = string | number
export type TableColumn = {
  title?: unknown
  dataIndex?: string | number | Array<string | number>
  key?: Key
  width?: number | string
  fixed?: boolean | 'left' | 'right'
  align?: 'left' | 'center' | 'right'
  /** A column of numbers: right aligned (an `align` wins) with digits of one width. */
  numeric?: boolean
  ellipsis?: boolean
  sorter?: boolean | ((a: Row, b: Row) => number)
  sortOrder?: SortOrder
  defaultSortOrder?: SortOrder
  sortDirections?: SortOrder[]
  customRender?: (info: { text: unknown; value: unknown; record: Row; index: number; column: TableColumn }) => VNodeChild
  /** The screens the column shows on. On the others its values are nowhere; `fold` keeps them. */
  responsive?: Screen[]
  /** Below this width of the box of the table (768, 992 or 1200px) the cell leaves its column and stands under the row, with its label. */
  fold?: TableFold
  /** Names the value in a stacked or folded cell. Left out, a `title` that is text; `false` gives the cell the whole line. */
  label?: string | false
  className?: string
  class?: string
  /** Columns under this one: it becomes a header group. */
  children?: TableColumn[]
  [extra: string]: unknown
}
type Pagination = {
  current?: number
  pageSize?: number
  total?: number
  defaultCurrent?: number
  defaultPageSize?: number
  showSizeChanger?: boolean
  pageSizeOptions?: Array<string | number>
  /** What stays after a new page size: `item` (the default), the first record on screen, or `page`, the number of the page. */
  keepOnResize?: 'item' | 'page'
  showTotal?: (total: number, range: [number, number]) => string
  showLessItems?: boolean
  hideOnSinglePage?: boolean
  simple?: boolean
  disabled?: boolean
  size?: string
  position?: string[]
  onChange?: (page: number, pageSize: number) => void
  onShowSizeChange?: (current: number, size: number) => void
  [extra: string]: unknown
}
/** The `rowSelection` of a table: which rows are ticked, and what the page hears of it. */
export type RowSelection = {
  type?: 'checkbox' | 'radio'
  selectedRowKeys?: Key[]
  onChange?: (keys: Key[], rows: Row[]) => void
  onSelect?: (record: Row, selected: boolean, rows: Row[], event: Event) => void
  onSelectAll?: (selected: boolean, rows: Row[], changeRows: Row[]) => void
  getCheckboxProps?: (record: Row) => { disabled?: boolean; [extra: string]: unknown }
  hideSelectAll?: boolean
  columnWidth?: number | string
  fixed?: boolean
}
type Expandable = {
  expandedRowKeys?: Key[]
  defaultExpandedRowKeys?: Key[]
  defaultExpandAllRows?: boolean
  rowExpandable?: (record: Row) => boolean
  expandedRowRender?: (info: { record: Row; index: number; indent: number; expanded: boolean }) => VNodeChild
  childrenColumnName?: string
}

const props = defineProps({
  columns: { type: Array as PropType<TableColumn[]>, default: () => [] },
  /** The records. Any object type: a row typed with an `interface` has no index signature and is taken too. */
  dataSource: { type: Array as PropType<readonly object[]>, default: () => [] },
  /** The field that identifies a record, or a function of the record and its index. */
  rowKey: { type: [String, Function] as PropType<string | ((record: Row, index: number) => Key)>, default: 'key' },
  /** The pagination object, or `false` for none. Left out, ten records a page. */
  pagination: { type: [Object, Boolean] as PropType<Pagination | false>, default: undefined },
  loading: { type: [Boolean, Object] as PropType<boolean | { spinning?: boolean }>, default: false },
  size: { type: String as PropType<'large' | 'middle' | 'small'>, default: 'large' },
  /** `x` scrolls sideways past that width (`'max-content'` fits the content); `y` caps the body height. */
  scroll: { type: Object as PropType<{ x?: number | string | boolean; y?: number | string }>, default: undefined },
  rowSelection: { type: Object as PropType<RowSelection>, default: undefined },
  rowClassName: { type: [String, Function] as PropType<string | ((record: Row, index: number) => string)>, default: undefined },
  /** Attributes and listeners of a row: `(record, index) => ({ onClick })`. */
  customRow: { type: Function as PropType<(record: Row, index: number) => Record<string, unknown>>, default: undefined },
  locale: { type: Object as PropType<{ emptyText?: string }>, default: undefined },
  showHeader: { type: Boolean, default: true },
  expandable: { type: Object as PropType<Expandable>, default: undefined },
  expandedRowKeys: { type: Array as PropType<Key[]>, default: undefined },
  defaultExpandedRowKeys: { type: Array as PropType<Key[]>, default: undefined },
  defaultExpandAllRows: { type: Boolean, default: false },
  rowExpandable: { type: Function as PropType<(record: Row) => boolean>, default: undefined },
  /** What names a row to a screen reader, on its checkbox and expander: a field or a function. Left out, the first column's text. */
  rowLabel: { type: [String, Function] as PropType<string | ((record: Row, index: number) => unknown)>, default: undefined },
  /** The name of the table for a screen reader. */
  caption: { type: String, default: undefined },
  /** Below this width of its own box (576, 768, 992 or 1200px) the table shows every record as a block of labels and values. `true` is `sm`. */
  stack: { type: [Boolean, String] as PropType<boolean | TableStack>, default: undefined },
})

const emit = defineEmits(['change', 'expand', 'expandedRowsChange', 'update:expandedRowKeys'])
const slots = useSlots()
const config = useIspaConfig()
const t = (key: string, fallback: string) => config.t(`ispa.table.${key}`, fallback)
// A checkbox in a row is not the control of a form item around the table.
provide(FORM_ITEM, null)

// ---------------------------------------------------------------- columns
const screens = useScreens()
const columnKey = (column: TableColumn, index: number): Key =>
  column.key ?? (Array.isArray(column.dataIndex) ? column.dataIndex.join('.') : column.dataIndex) ?? `col-${index}`
const shown = (column: TableColumn) => {
  const known = Object.keys(screens.value).length > 0
  return !column.responsive || !known || column.responsive.some((s) => screens.value[s])
}
const isGroup = (column: TableColumn) => Array.isArray(column.children) && column.children.length > 0
// A header group keeps only its shown columns, and goes when none is left.
const shownTree = (columns: TableColumn[]): TableColumn[] =>
  columns.filter(shown).flatMap((column) => {
    if (!isGroup(column)) return [column]
    const children = shownTree(column.children!)
    return children.length ? [{ ...column, children }] : []
  })
const columnTree = computed(() => shownTree(props.columns))
const leavesOf = (columns: TableColumn[]): TableColumn[] => columns.flatMap((c) => (isGroup(c) ? leavesOf(c.children!) : [c]))
/** The body's columns: the leaves of any header groups. */
const visibleColumns = computed(() => leavesOf(columnTree.value))
type HeaderCellInfo = { column: TableColumn; leaf: number; colSpan: number; rowSpan: number }
/** A grouped header: a group spans its leaves, a leaf spans the rows below it. */
const headerRows = computed<HeaderCellInfo[][]>(() => {
  const depth = (columns: TableColumn[]): number => Math.max(...columns.map((c) => (isGroup(c) ? 1 + depth(c.children!) : 1)), 1)
  const total = depth(columnTree.value)
  const rows: HeaderCellInfo[][] = Array.from({ length: total }, () => [])
  let leaf = 0
  const walk = (columns: TableColumn[], level: number) => {
    for (const column of columns) {
      if (isGroup(column)) {
        rows[level]!.push({ column, leaf: -1, colSpan: leavesOf(column.children!).length, rowSpan: 1 })
        walk(column.children!, level + 1)
      } else rows[level]!.push({ column, leaf: leaf++, colSpan: 1, rowSpan: total - level })
    }
  }
  walk(columnTree.value, 0)
  return rows
})
const fixedSide = (column: TableColumn) => (column.fixed === 'right' ? 'right' : column.fixed === true || column.fixed === 'left' ? 'left' : undefined)
const anyFixedLeft = computed(() => visibleColumns.value.some((c) => fixedSide(c) === 'left'))
const anyFixedRight = computed(() => visibleColumns.value.some((c) => fixedSide(c) === 'right'))
const anyFixed = computed(() => visibleColumns.value.some((c) => fixedSide(c)))

// ---------------------------------------------------------------- sorting
// The columns that can sort are the leaves, so a child of a grouped header is found too. A column without a key or a
// field is named by its place among them.
const leafColumns = computed(() => leavesOf(props.columns))
const sortKeyOf = (column: TableColumn): Key => columnKey(column, leafColumns.value.indexOf(column))
type SortState = { key: Key | undefined; order: SortOrder }
const controlledSort = computed(() => leafColumns.value.some((c) => 'sortOrder' in c && c.sorter))
const innerSort = ref<SortState>((() => {
  const column = leafColumns.value.find((c) => c.sorter && c.defaultSortOrder)
  return column ? { key: sortKeyOf(column), order: column.defaultSortOrder ?? null } : { key: undefined, order: null }
})())
const sortState = computed<SortState>(() => {
  if (!controlledSort.value) return innerSort.value
  const column = leafColumns.value.find((c) => c.sorter && c.sortOrder)
  return column ? { key: sortKeyOf(column), order: column.sortOrder ?? null } : { key: undefined, order: null }
})
const orderOf = (column: TableColumn): SortOrder => (sortState.value.key === sortKeyOf(column) ? sortState.value.order : null)
const sortedColumn = computed(() => leafColumns.value.find((c) => sortKeyOf(c) === sortState.value.key && sortState.value.order))

// ---------------------------------------------------------------- data, tree rows and pages
const childrenName = computed(() => props.expandable?.childrenColumnName ?? 'children')
const source = computed(() => props.dataSource as Row[])
const sortedData = computed(() => {
  const column = sortedColumn.value
  // `sorter: true` sorts on the server: the records stay in the order given.
  const compare = typeof column?.sorter === 'function' ? column.sorter : undefined
  return sortRecords(source.value, compare, sortState.value.order)
})

const innerPage = ref<number>((props.pagination && props.pagination.defaultCurrent) || 1)
const innerPageSize = ref<number>((props.pagination && props.pagination.defaultPageSize) || 10)
const merged = computed(() => {
  if (props.pagination === false) return false
  const given = props.pagination ?? {}
  return {
    ...given,
    current: given.current ?? innerPage.value,
    pageSize: given.pageSize ?? innerPageSize.value,
    // A total of 0 (or none) counts the records given.
    total: given.total && given.total > 0 ? given.total : sortedData.value.length,
  }
})
// A page past the end (records removed) shows the last page.
const pageState = computed(() => {
  const m = merged.value
  if (!m) return false
  const last = Math.max(1, Math.ceil(m.total / m.pageSize))
  return { ...m, current: Math.min(m.current, last) }
})
const pageData = computed(() => pageRecords(sortedData.value, pageState.value))

// Without a key field the position is the key: counted over all pages, and under the parent's key in a tree.
const keyOf = (record: Row, index: number, parent?: Key, offset = 0): Key =>
  rowKeyOf(record, index, props.rowKey, parent === undefined ? offset + index : `${parent}-${index}`)
const childrenOf = (record: Row): Row[] => {
  const children = record[childrenName.value]
  return Array.isArray(children) ? (children as Row[]) : []
}
const isTree = computed(() => source.value.some((record) => childrenOf(record).length > 0))

// ---------------------------------------------------------------- expansion
const expandedRender = computed(() => (slots.expandedRowRender ? 'slot' : props.expandable?.expandedRowRender ? 'prop' : undefined))
const allKeys = (records: Row[], out: Key[] = [], parent?: Key): Key[] => {
  records.forEach((record, index) => {
    const key = keyOf(record, index, parent)
    out.push(key)
    allKeys(childrenOf(record), out, key)
  })
  return out
}
const innerExpanded = ref<Key[]>(
  props.expandable?.defaultExpandedRowKeys ??
    props.defaultExpandedRowKeys ??
    (props.defaultExpandAllRows || props.expandable?.defaultExpandAllRows ? allKeys(source.value) : []),
)
const expandedKeys = computed<Key[]>(() => props.expandedRowKeys ?? props.expandable?.expandedRowKeys ?? innerExpanded.value)
const canExpand = (record: Row) => {
  const test = props.rowExpandable ?? props.expandable?.rowExpandable
  return test ? test(record) : true
}
function toggleExpand(record: Row, key: Key) {
  const open = !expandedKeys.value.includes(key)
  const next = open ? [...expandedKeys.value, key] : expandedKeys.value.filter((k) => k !== key)
  innerExpanded.value = next
  emit('expand', open, record)
  emit('update:expandedRowKeys', next)
  emit('expandedRowsChange', next)
}

/** The rows to draw: the page's records and, in a tree, the children of the expanded ones. */
const rows = computed(() => {
  const out: Array<{ record: Row; key: Key; index: number; level: number; hasChildren: boolean }> = []
  const page = pageState.value
  const offset = page ? (page.current - 1) * page.pageSize : 0
  const walk = (records: Row[], level: number, parent?: Key) =>
    records.forEach((record, index) => {
      const key = keyOf(record, index, parent, offset)
      const children = childrenOf(record)
      out.push({ record, key, index, level, hasChildren: children.length > 0 })
      if (children.length && expandedKeys.value.includes(key)) walk(children, level + 1, key)
    })
  walk(pageData.value, 0)
  return out
})

// ---------------------------------------------------------------- selection
const selection = computed(() => props.rowSelection)
const innerSelected = ref<Key[]>([])
const selectedKeys = computed<Key[]>(() => selection.value?.selectedRowKeys ?? innerSelected.value)
const selectedSet = computed(() => new Set(selectedKeys.value))
// Records seen on any page, so the rows of a selection that spans pages can still be reported.
const seen = new Map<Key, Row>()
watch(rows, (list) => list.forEach(({ record, key }) => seen.set(key, record)), { immediate: true })
const disabledRow = (record: Row) => !!selection.value?.getCheckboxProps?.(record)?.disabled
const pageKeys = computed(() => rows.value.filter((row) => !disabledRow(row.record)).map((row) => row.key))
const allChecked = computed(() => pageKeys.value.length > 0 && pageKeys.value.every((key) => selectedSet.value.has(key)))
const someChecked = computed(() => !allChecked.value && pageKeys.value.some((key) => selectedSet.value.has(key)))

function commitSelection(next: Key[]) {
  if (!selection.value?.selectedRowKeys) innerSelected.value = next
  selection.value?.onChange?.(next, next.map((key) => seen.get(key)).filter((row): row is Row => !!row))
}
function selectRow(record: Row, key: Key, checked: boolean, event: Event) {
  const radio = selection.value?.type === 'radio'
  const next = radio ? [key] : checked ? [...selectedKeys.value.filter((k) => k !== key), key] : selectedKeys.value.filter((k) => k !== key)
  commitSelection(next)
  selection.value?.onSelect?.(record, checked, next.map((k) => seen.get(k)).filter((row): row is Row => !!row), event)
}
function selectAll(checked: boolean) {
  const page = new Set(pageKeys.value)
  const next = checked ? [...selectedKeys.value.filter((k) => !page.has(k)), ...pageKeys.value] : selectedKeys.value.filter((k) => !page.has(k))
  const changed = pageKeys.value.filter((key) => selectedSet.value.has(key) !== checked)
  commitSelection(next)
  selection.value?.onSelectAll?.(checked, next.map((k) => seen.get(k)).filter((row): row is Row => !!row), changed.map((k) => seen.get(k)!).filter(Boolean))
}

// ---------------------------------------------------------------- events
function sorterInfo(state: SortState) {
  const column = leafColumns.value.find((c) => sortKeyOf(c) === state.key)
  return { column: state.order ? column : undefined, columnKey: state.key, field: column?.dataIndex, order: state.order ?? undefined }
}
type PageView = Exclude<typeof pageState.value, false>
function emitChange(action: 'paginate' | 'sort', page: PageView | false = pageState.value, sort = sortState.value) {
  emit('change', page === false ? {} : { ...page }, {}, sorterInfo(sort), { action, currentDataSource: sortedData.value })
}
function changePage(page: number, pageSize: number) {
  const before = pageState.value
  if (!before) return
  innerPage.value = page
  innerPageSize.value = pageSize
  before.onChange?.(page, pageSize)
  if (pageSize !== before.pageSize) before.onShowSizeChange?.(page, pageSize)
  emitChange('paginate', { ...before, current: page, pageSize })
}
function toggleSort(column: TableColumn) {
  if (!column.sorter) return
  const next: SortState = { key: sortKeyOf(column), order: nextSortOrder(orderOf(column), column.sortDirections) }
  if (!controlledSort.value) innerSort.value = next
  const page = pageState.value
  // A new order is read from its top: a sort from a later page goes back to page 1 and says so.
  if (page && page.current > 1) {
    innerPage.value = 1
    page.onChange?.(1, page.pageSize)
    emitChange('sort', { ...page, current: 1 }, next)
  } else emitChange('sort', page, next)
}
const uid = useId()
const titleId = (leaf: number) => `${uid}-th-${leaf}`

// ---------------------------------------------------------------- row names
function nameOfRow(key: string, fallback: string, record: Row, index: number) {
  const given = props.rowLabel
  const value = typeof given === 'function'
    ? given(record, index)
    : cellValue(record, (given ?? visibleColumns.value.find((c) => c.dataIndex !== undefined)?.dataIndex) as never)
  const named = typeof value === 'string' || typeof value === 'number' ? String(value).trim() : ''
  return named ? `${t(key, fallback)}: ${named}` : t(key, fallback)
}

// ---------------------------------------------------------------- pagination view
const paginationShown = computed(() => {
  const page = pageState.value
  if (!page || !page.total) return false
  return !(page.hideOnSinglePage && page.total <= page.pageSize)
})
const paginationSize = computed(() => {
  const page = pageState.value
  if (page && page.size) return page.size === 'small' ? 'xs' : 'base'
  return props.size === 'large' ? 'base' : 'xs'
})
const paginationAlign = computed(() => {
  const position = (pageState.value && pageState.value.position?.[0]) || 'bottomRight'
  return position.endsWith('Left') ? 'justify-start' : position.endsWith('Center') ? 'justify-center' : 'justify-end'
})

// ---------------------------------------------------------------- layout and look
// The scrolled empty box: minus the cell padding, plus 16px, whatever the size (a small table's empty row grows 16px).
const EMPTY_SCROLL_BOX = { large: '-m-4 p-4', middle: '-mx-2 -my-3 p-4', small: '-m-2 p-4' } as const
const SELECTION_PADDING = { large: 'px-2', middle: 'ps-0.5 pe-2', small: 'ps-0.5 pe-2' } as const
const cellPadding = computed(() => PADDING[props.size] ?? PADDING.large)
const selectionPadding = computed(() => SELECTION_PADDING[props.size] ?? SELECTION_PADDING.large)
const scrollX = computed(() => props.scroll?.x)
const scrollY = computed(() => props.scroll?.y)
const tableFixedLayout = computed(
  () => scrollX.value !== 'max-content' && (scrollY.value !== undefined || anyFixed.value || visibleColumns.value.some((c) => c.ellipsis)),
)
const ALIGN = { left: 'text-start', center: 'text-center', right: 'text-end' } as const
const alignClass = (column: TableColumn) => (column.align ? ALIGN[column.align] : column.numeric ? 'text-end' : 'text-start')
const endAligned = (column: TableColumn) => alignClass(column) === 'text-end'
const columnClass = (column: TableColumn) => [column.className, column.class].filter(Boolean)
const spinning = computed(() => (typeof props.loading === 'object' ? props.loading.spinning !== false : props.loading))
// Under the expressive layer, loading shows skeleton rows (one page, at most ten) in place of the spinner overlay.
const rootEl = ref<HTMLElement | null>(null)
const expressive = useExpressiveMotion(() => rootEl.value)
const skeletonOn = computed(() => spinning.value && expressive.value)
const skeletonRows = computed(() => Math.max(1, Math.min(10, pageState.value ? pageState.value.pageSize : 10)))
const hasExpandColumn = computed(() => !!expandedRender.value)
const totalColumns = computed(() => visibleColumns.value.length + (selection.value ? 1 : 0) + (hasExpandColumn.value ? 1 : 0))

// ---------------------------------------------------------------- a table that fits its box
// Only the display of the cells changes with the width, in CSS: every cell is there once, whatever the width.
const stackAt = computed(() => tableStack(props.stack))
/** A header group spans columns that would no longer stand side by side, so its columns do not fold. */
const foldAt = computed(() => (headerRows.value.length > 1 ? undefined : widestFold(visibleColumns.value)))
const fits = computed(() => !!stackAt.value || !!foldAt.value)
const boxClass = computed(() => {
  if (!fits.value) return ''
  const start = hasExpandColumn.value ? (selection.value ? 'both' : 'expand') : selection.value ? 'choice' : 'none'
  return [TABLE_BOX, TABLE_PAD[props.size] ?? TABLE_PAD.large, TABLE_INSET[start], stackAt.value ? TABLE_BOX_STACK[stackAt.value] : '', foldAt.value ? TABLE_BOX_FOLD[foldAt.value] : '']
})
const tracks = computed(() =>
  foldAt.value ? tableTracks(visibleColumns.value, [...(hasExpandColumn.value ? ['48px'] : []), ...(selection.value ? [cssLength(selection.value.columnWidth ?? 32)] : [])]) : undefined,
)
const fit = (stack: keyof typeof TABLE_STACK, fold: keyof typeof TABLE_FOLD) => [foldAt.value ? TABLE_FOLD[fold] : '', stackAt.value ? TABLE_STACK[stack] : '']
const foldsAt = (column: TableColumn) => (foldAt.value ? tableFold(column.fold) : undefined)
function fitHead(column: TableColumn) {
  const part = column.sorter ? 'head-sort' : 'head'
  const fold = foldsAt(column)
  return [...fit(part, 'head'), fold ? TABLE_FOLD_COLUMN[fold][part] : '']
}
/** The first column names the record, so it has no label unless it is given one. */
const fitCells = computed(() =>
  visibleColumns.value.map((column, index) => {
    if (!fits.value) return undefined
    const label = index === 0 && !column.label ? undefined : tableLabel(column)
    const part = label === undefined ? 'cell' : 'cell-label'
    const fold = foldsAt(column)
    return { label, class: [...fit(part, 'cell'), fold ? TABLE_FOLD_COLUMN[fold][part] : ''].join(' ') }
  }),
)
const fitStart = (start: keyof typeof TABLE_START) => [...fit('cell-start', 'cell'), stackAt.value ? TABLE_START[start] : '']
/** What is no longer drawn as a table keeps its meaning only when the roles are written. */
const role = (name: string) => (fits.value ? name : undefined)
const quietHead = computed(() => !visibleColumns.value.some((c) => c.sorter) && !(selection.value && selection.value.type !== 'radio' && !selection.value.hideSelectAll))

// Header and body colours are opaque, so sticky cells hide what scrolls under them.
// Tree rows indent 15px a level (`indentSize`), as literal classes for the Tailwind scanner.
const INDENT = ['w-0', 'w-[15px]', 'w-[30px]', 'w-[45px]', 'w-[60px]', 'w-[75px]', 'w-[90px]', 'w-[105px]']

// ---------------------------------------------------------------- body cells
const renderTitle = (title: unknown): VNodeChild => (typeof title === 'function' ? (title as () => VNodeChild)() : (title as VNodeChild))
const BodyCell = (p: { column: TableColumn; record: Row; index: number }) => {
  const text = cellValue(p.record, p.column.dataIndex as never)
  const slotted = slots.bodyCell?.({ column: p.column, record: p.record, index: p.index, text, value: text })
  if (!isEmptyNodes(slotted)) return slotted
  if (p.column.customRender) return p.column.customRender({ text, value: text, record: p.record, index: p.index, column: p.column })
  return text === undefined || text === null ? '' : typeof text === 'object' ? JSON.stringify(text) : String(text)
}
BodyCell.props = ['column', 'record', 'index']
const HeaderCell = (p: { column: TableColumn; index: number }) => {
  const slotted = slots.headerCell?.({ column: p.column, title: p.column.title, index: p.index })
  return isEmptyNodes(slotted) ? renderTitle(p.column.title) : slotted
}
HeaderCell.props = ['column', 'index']
const ExpandedRow = (p: { record: Row; index: number; level: number }) =>
  slots.expandedRowRender
    ? slots.expandedRowRender({ record: p.record, index: p.index, indent: p.level, expanded: true })
    : props.expandable?.expandedRowRender?.({ record: p.record, index: p.index, indent: p.level, expanded: true })
ExpandedRow.props = ['record', 'index', 'level']

const rowClass = (record: Row, index: number) => (typeof props.rowClassName === 'function' ? props.rowClassName(record, index) : props.rowClassName)
const rowAttrs = (record: Row, index: number) => props.customRow?.(record, index) ?? {}

// ---------------------------------------------------------------- widths, scroll and fixed columns
const tableEl = ref<HTMLTableElement>()
const scrollEl = ref<HTMLElement>()
const ping = ref({ left: false, right: false })
const widthOf = (column: TableColumn) => (column.width === undefined ? undefined : cssLength(column.width))
let tableStyleNames: string[] = []
let bodyStyleNames: string[] = []
let fixedNames: string[] = []
const colStyleNames = new WeakMap<HTMLElement, string[]>()

// A cut cell can be focused or tapped, and then wraps to show its whole text.
function markCut(table: HTMLTableElement) {
  for (const cell of table.querySelectorAll<HTMLElement>('td[data-ellipsis]')) {
    // The focused cell is unwrapped, so it no longer measures as cut.
    if (cell === document.activeElement) continue
    if (cell.scrollWidth > cell.clientWidth) {
      cell.tabIndex = 0
      cell.title = cell.textContent?.trim() ?? ''
    } else {
      cell.removeAttribute('tabindex')
      cell.removeAttribute('title')
    }
  }
}

function layout() {
  const table = tableEl.value
  if (!table) return
  markCut(table)
  // Stacked or folded, the table is as wide as its box, and no column is fixed.
  const free = getComputedStyle(table).display === 'table'
  const x = free ? scrollX.value : undefined
  const style: Record<string, string> = {}
  // A sideways-scrolling table is never narrower than its box (`true` keeps the natural width).
  if (x === true) Object.assign(style, { width: 'auto', minWidth: '100%' })
  else if (x !== undefined && x !== false) Object.assign(style, { width: x === 'max-content' ? 'max-content' : cssLength(x), minWidth: '100%' })
  if (tableFixedLayout.value) style.tableLayout = 'fixed'
  tableStyleNames = applyImportant(table, style, tableStyleNames)
  if (scrollEl.value) bodyStyleNames = applyImportant(scrollEl.value, scrollY.value !== undefined ? { maxHeight: cssLength(scrollY.value), overflowY: 'auto' } : {}, bodyStyleNames)

  const cols = [...table.querySelectorAll<HTMLElement>(':scope > colgroup > col')]
  for (const col of cols) {
    const width = col.dataset.width
    colStyleNames.set(col, applyImportant(col, width ? { width } : {}, colStyleNames.get(col)))
  }
  // Sticky offsets: the width of the fixed cells before a fixed cell on its side, read from the header.
  // A grouped header has no row of every column: measure the first body row then.
  const header = headerRows.value.length > 1 ? table.tBodies[0]?.querySelector<HTMLTableRowElement>('tr[data-part="row"]') : table.tHead?.rows[0]
  if (!header) return
  const cells = [...header.cells] as HTMLElement[]
  const measure = (cell: HTMLElement, index: number) => cell.offsetWidth || Number.parseFloat(cols[index]?.dataset.width ?? '') || 0
  const offsets = new Map<number, Record<string, string>>()
  let left = 0
  cells.forEach((cell, i) => {
    if (cell.dataset.fixed !== 'left') return
    offsets.set(i, { left: `${left}px` })
    left += measure(cell, i)
  })
  let right = 0
  for (let i = cells.length - 1; i >= 0; i--) {
    if (cells[i]!.dataset.fixed !== 'right') continue
    offsets.set(i, { right: `${right}px` })
    right += measure(cells[i]!, i)
  }
  if (scrollEl.value) fixedNames = applyImportant(scrollEl.value, { ...(left ? { '--i-table-fixed-left': `${left}px` } : {}), ...(right ? { '--i-table-fixed-right': `${right}px` } : {}) }, fixedNames)
  for (const row of [...table.rows] as HTMLTableRowElement[]) {
    if (row.dataset.part === 'expanded-row' || row.dataset.part === 'empty-row') continue
    ;([...row.cells] as HTMLElement[]).forEach((cell, i) => {
      const offset = offsets.get(i)
      if (offset) colStyleNames.set(cell, applyImportant(cell, free ? offset : {}, colStyleNames.get(cell)))
    })
  }
  onScroll()
}
function onScroll() {
  const el = scrollEl.value
  if (!el) return
  ping.value = { left: el.scrollLeft > 0, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 }
}
let observer: ResizeObserver | undefined
onMounted(() => {
  layout()
  if (typeof ResizeObserver !== 'undefined' && tableEl.value) {
    observer = new ResizeObserver(() => layout())
    observer.observe(tableEl.value)
  }
})
onUpdated(() => nextTick(layout))
onBeforeUnmount(() => observer?.disconnect())

const lastLeft = computed(() => {
  let last = -1
  visibleColumns.value.forEach((c, i) => fixedSide(c) === 'left' && (last = i))
  return last
})
const firstRight = computed(() => visibleColumns.value.findIndex((c) => fixedSide(c) === 'right'))
// The browser does not know what the fixed columns cover. With the scroll padding it brings a control that gets the focus out from behind them. A control in a
// fixed column is in sight already: without the padding the table does not move for it.
const scrollPadding = computed(() => [anyFixedLeft.value || selection.value?.fixed ? 'not-has-[:is(th,td).sticky:focus-within]:scroll-pl-(--i-table-fixed-left)' : '', anyFixedRight.value ? 'not-has-[:is(th,td).sticky:focus-within]:scroll-pr-(--i-table-fixed-right)' : ''])
const fixedClass = (column: TableColumn, index: number) => {
  const side = fixedSide(column)
  if (!side) return ''
  const shadow =
    side === 'left' && index === lastLeft.value && ping.value.left
      ? 'after:pointer-events-none after:absolute after:inset-y-0 after:end-0 after:w-[30px] after:translate-x-full after:shadow-[inset_10px_0_8px_-8px_rgb(5_5_5/0.06)]'
      : side === 'right' && index === firstRight.value && ping.value.right
        ? 'after:pointer-events-none after:absolute after:inset-y-0 after:start-0 after:w-[30px] after:-translate-x-full after:shadow-[inset_-10px_0_8px_-8px_rgb(5_5_5/0.06)]'
        : ''
  return `sticky z-[2] ${shadow}`
}
const sortLabel = (order: SortOrder) =>
  order === 'ascend' ? t('sortDesc', 'Click to sort descending') : order === 'descend' ? t('cancelSort', 'Click to cancel sorting') : t('sortAsc', 'Click to sort ascending')
const ariaSort = (order: SortOrder) => (order === 'ascend' ? 'ascending' : order === 'descend' ? 'descending' : 'none')

defineExpose({ selectedRowKeys: selectedKeys })
</script>

<template>
  <div ref="rootEl" class="i-table clear-both max-w-full" :data-size="size" :aria-busy="skeletonOn ? 'true' : undefined">
    <ISpin :spinning="spinning && !skeletonOn">
      <div class="relative rounded-t-[10px] bg-surface text-sm/[1.5714285714285714] text-ink/88" data-part="container">
        <div ref="scrollEl" class="overflow-x-auto" :class="[scrollPadding, boxClass]" data-part="scroll" @scroll.passive="onScroll">
          <table ref="tableEl" class="w-full border-separate border-spacing-0 text-start" :class="fit('table', 'table')" :style="tracks" :role="role('table')">
            <caption v-if="caption" class="sr-only">{{ caption }}</caption>
            <colgroup :class="fit('columns', 'columns')">
              <col v-if="hasExpandColumn" data-width="48px" />
              <col v-if="selection" :data-width="cssLength(selection.columnWidth ?? 32)" />
              <col v-for="(column, i) in visibleColumns" :key="columnKey(column, i)" :data-width="widthOf(column)" />
            </colgroup>
            <thead v-if="showHeader" :class="[scrollY !== undefined ? 'sticky top-0 z-[3]' : '', fit(quietHead ? 'thead-quiet' : 'thead', 'part')]" :role="role('rowgroup')" data-part="thead">
              <tr v-for="(cells, r) in headerRows" :key="r" :class="fit('head-row', 'part')" :role="role('row')">
                <th
                  v-if="hasExpandColumn && r === 0"
                  :rowspan="headerRows.length > 1 ? headerRows.length : undefined"
                  :class="[HEADER_BG, LINE, cellPadding, 'border-b first:rounded-ss-[10px]', anyFixedLeft ? 'sticky z-[2]' : '', fit('head', 'head')]"
                  :data-fixed="anyFixedLeft ? 'left' : undefined"
                  :role="role('columnheader')"
                  data-part="expand-th"
                />
                <th
                  v-if="selection && r === 0"
                  :rowspan="headerRows.length > 1 ? headerRows.length : undefined"
                  scope="col"
                  :class="[HEADER_BG, LINE, selectionPadding, 'border-b text-center first:rounded-ss-[10px]', size === 'large' ? 'py-4' : size === 'middle' ? 'py-3' : 'py-2', anyFixedLeft || selection.fixed ? 'sticky z-[3]' : '', fit('head-choice', 'head'), stackAt ? 'table-stacked:w-8' : '']"
                  :data-fixed="anyFixedLeft || selection.fixed ? 'left' : undefined"
                  :role="role('columnheader')"
                  data-part="selection"
                >
                  <ICheckbox
                    class="align-middle"
                    v-if="selection.type !== 'radio' && !selection.hideSelectAll"
                    :model-value="allChecked"
                    :indeterminate="someChecked"
                    :disabled="!pageKeys.length"
                    :aria-label="t('selectAll', 'Select all')"
                    @update:model-value="selectAll"
                  />
                </th>
                <template v-for="(cell, c) in cells" :key="c">
                <th
                  v-if="cell.leaf < 0"
                  scope="colgroup"
                  :colspan="cell.colSpan"
                  :class="[
                    HEADER_BG,
                    LINE,
                    cellPadding,
                    cell.column.align || cell.column.numeric ? alignClass(cell.column) : 'text-center',
                    columnClass(cell.column),
                    'relative border-b font-semibold break-words text-ink/88',
                    r === 0 ? 'first:rounded-ss-[10px] last:rounded-se-[10px]' : '',
                    c < cells.length - 1
                      ? 'before:absolute before:end-0 before:top-1/2 before:h-[1.6em] before:w-px before:-translate-y-1/2 before:bg-border'
                      : '',
                    fit('head', 'head'),
                  ]"
                  :role="role('columnheader')"
                  data-part="th-group"
                >
                  <HeaderCell :column="cell.column" :index="-1" />
                </th>
                <th
                  v-else
                  scope="col"
                  :rowspan="cell.rowSpan > 1 ? cell.rowSpan : undefined"
                  :class="[
                    orderOf(cell.column) ? SORTED_HEADER_BG : HEADER_BG,
                    LINE,
                    cellPadding,
                    alignClass(cell.column),
                    columnClass(cell.column),
                    fixedClass(cell.column, cell.leaf),
                    'relative border-b font-semibold break-words text-ink/88',
                    r === 0 ? 'first:rounded-ss-[10px] last:rounded-se-[10px]' : '',
                    c < cells.length - 1 && !orderOf(cell.column)
                      ? 'before:absolute before:end-0 before:top-1/2 before:h-[1.6em] before:w-px before:-translate-y-1/2 before:bg-border'
                      : '',
                    cell.column.sorter ? 'cursor-pointer hover:bg-[color-mix(in_srgb,var(--color-ink)_6%,var(--color-surface))] hover:before:bg-transparent' : '',
                    cell.column.ellipsis ? 'truncate' : '',
                    fitHead(cell.column),
                  ]"
                  :data-fixed="fixedSide(cell.column)"
                  :role="role('columnheader')"
                  :aria-sort="cell.column.sorter ? ariaSort(orderOf(cell.column)) : undefined"
                  :aria-labelledby="cell.column.sorter ? titleId(cell.leaf) : undefined"
                  data-part="th"
                  @click="toggleSort(cell.column)"
                >
                  <!-- At the end of a column the row is reversed, so the label stays on the edge and the carets sit before it. -->
                  <div v-if="cell.column.sorter" class="flex flex-auto items-center" :class="endAligned(cell.column) ? 'flex-row-reverse' : 'justify-between'" data-part="sorters">
                    <!-- Beside the button, not inside it: a `headerCell` slot may hold controls of its own. -->
                    <span :id="titleId(cell.leaf)" class="relative z-[1] min-w-0" :class="endAligned(cell.column) ? '' : 'flex-1'"><HeaderCell :column="cell.column" :index="cell.leaf" /></span>
                    <button
                      type="button"
                      :class="endAligned(cell.column) ? 'me-1' : 'ms-1'"
                      class="inline-flex cursor-pointer flex-col items-center border-0 bg-transparent p-0 rounded-sm text-ink/45 after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      :aria-labelledby="titleId(cell.leaf)"
                      :title="sortLabel(orderOf(cell.column))"
                      data-part="sorter"
                    >
                      <svg viewBox="0 0 1024 1024" class="size-3" :class="orderOf(cell.column) === 'ascend' ? 'text-primary-mark expressive:animate-caret-turn' : ''" fill="currentColor" aria-hidden="true">
                        <path d="M858.9 689L530.5 308.2c-9.4-10.9-27.5-10.9-37 0L165.1 689c-12.2 14.2-1.2 35 18.5 35h656.8c19.7 0 30.7-20.8 18.5-35z" />
                      </svg>
                      <svg viewBox="0 0 1024 1024" class="-mt-[0.3em] size-3" :class="orderOf(cell.column) === 'descend' ? 'text-primary-mark expressive:animate-caret-turn' : ''" fill="currentColor" aria-hidden="true">
                        <path d="M840.4 300H183.6c-19.7 0-30.7 20.8-18.5 35l328.4 380.8c9.4 10.9 27.5 10.9 37 0L858.9 335c12.2-14.2 1.2-35-18.5-35z" />
                      </svg>
                    </button>
                  </div>
                  <HeaderCell v-else :column="cell.column" :index="cell.leaf" />
                </th>
                </template>
              </tr>
            </thead>
            <tbody class="tabular-nums" :class="fit('tbody', 'part')" :role="role('rowgroup')" data-part="tbody">
              <template v-if="skeletonOn">
                <tr v-for="n in skeletonRows" :key="`skeleton-${n}`" aria-hidden="true" :class="fit('row', 'row')" data-part="skeleton-row">
                  <td v-for="c in totalColumns" :key="c" :class="[LINE, cellPadding, 'border-b', fit('cell', 'cell')]"><ISkeleton :lines="1" /></td>
                </tr>
              </template>
              <template v-else v-for="row in rows" :key="row.key">
                <tr
                  v-bind="{ ...(fits ? { role: 'row' } : {}), ...rowAttrs(row.record, row.index) }"
                  :class="[
                    fit('row', 'row'),
                    rowClass(row.record, row.index),
                    'group/row expressive:[&>td]:transition-colors expressive:[&>td]:duration-100',
                    selectedSet.has(row.key)
                      // Dark `primary-soft` is see-through, which would show the columns under a fixed cell.
                      ? '[&>td]:bg-primary-soft hover:[&>td]:bg-[color-mix(in_srgb,var(--color-primary)_14%,var(--color-surface))] dark:[&>td]:bg-[color-mix(in_srgb,var(--color-primary)_18%,var(--color-surface))] dark:hover:[&>td]:bg-[color-mix(in_srgb,var(--color-primary)_24%,var(--color-surface))] expressive:[&>td]:duration-fast'
                      : 'hover:[&>td]:bg-[color-mix(in_srgb,var(--color-ink)_2%,var(--color-surface))]',
                  ]"
                  :data-row-key="row.key"
                  :aria-selected="selection ? selectedSet.has(row.key) : undefined"
                  data-part="row"
                >
                  <td v-if="hasExpandColumn" :class="[LINE, cellPadding, 'border-b bg-surface text-center', anyFixedLeft ? 'sticky z-[2]' : '', fitStart('expand')]" :role="role('cell')">
                    <button
                      v-if="row.level === 0 && canExpand(row.record)"
                      type="button"
                      class="relative inline-flex size-[17px] scale-[0.94] items-center justify-center rounded-sm border border-border-strong bg-surface align-[-3px] text-ink/88 after:absolute after:-inset-1.5 hover:border-current focus-visible:border-current"
                      :aria-expanded="expandedKeys.includes(row.key)"
                      :aria-label="expandedKeys.includes(row.key) ? nameOfRow('collapse', 'Collapse row', row.record, row.index) : nameOfRow('expand', 'Expand row', row.record, row.index)"
                      data-part="expand"
                      @click.stop="toggleExpand(row.record, row.key)"
                    >
                      <span class="absolute inset-x-[3px] top-[7px] h-px bg-current" />
                      <span v-if="!expandedKeys.includes(row.key)" class="absolute inset-y-[3px] start-[7px] w-px bg-current" />
                    </button>
                  </td>
                  <td
                    v-if="selection"
                    :class="[LINE, selectionPadding, size === 'large' ? 'py-4' : size === 'middle' ? 'py-3' : 'py-2', 'border-b bg-surface text-center', anyFixedLeft || selection.fixed ? 'sticky z-[2]' : '', fitStart(hasExpandColumn ? 'after' : 'choice')]"
                    :role="role('cell')"
                    data-part="selection-cell"
                  >
                    <IRadio
                      class="align-middle"
                      v-if="selection.type === 'radio'"
                      :checked="selectedSet.has(row.key)"
                      :disabled="disabledRow(row.record)"
                      :aria-label="nameOfRow('selectRow', 'Select row', row.record, row.index)"
                      @change="(event: Event) => selectRow(row.record, row.key, true, event)"
                    />
                    <ICheckbox
                      class="align-middle"
                      v-else
                      :model-value="selectedSet.has(row.key)"
                      :disabled="disabledRow(row.record)"
                      :aria-label="nameOfRow('selectRow', 'Select row', row.record, row.index)"
                      @change="(event: Event) => selectRow(row.record, row.key, (event.target as HTMLInputElement).checked, event)"
                    />
                  </td>
                  <td
                    v-for="(column, i) in visibleColumns"
                    :key="columnKey(column, i)"
                    :class="[
                      LINE,
                      cellPadding,
                      alignClass(column),
                      columnClass(column),
                      fixedClass(column, i),
                      'border-b break-words transition-colors duration-fast motion-reduce:transition-none',
                      fixedSide(column) ? 'bg-surface' : orderOf(column) ? HEADER_BG : '',
                      column.numeric ? 'tabular-nums' : '',
                      column.ellipsis ? 'truncate focus:overflow-visible focus:whitespace-normal' : '',
                      fitCells[i]?.class,
                    ]"
                    :role="role('cell')"
                    :data-label="fitCells[i]?.label"
                    :data-ellipsis="column.ellipsis ? '' : undefined"
                    data-part="td"
                  >
                    <template v-if="i === 0 && isTree">
                      <!-- The indent and the button float, so block content sits beside them. -->
                      <span class="float-start h-px" :class="INDENT[Math.min(row.level, INDENT.length - 1)]" data-part="indent" />
                      <button
                        v-if="row.hasChildren"
                        type="button"
                        class="relative float-start me-2 mt-[2.5px] flex size-[17px] scale-[0.94] items-center justify-center rounded-sm border border-border-strong bg-surface after:absolute after:-inset-1.5 hover:border-current"
                        :aria-expanded="expandedKeys.includes(row.key)"
                        :aria-label="expandedKeys.includes(row.key) ? nameOfRow('collapse', 'Collapse row', row.record, row.index) : nameOfRow('expand', 'Expand row', row.record, row.index)"
                        data-part="tree-expand"
                        @click.stop="toggleExpand(row.record, row.key)"
                      >
                        <span class="absolute inset-x-[3px] top-[7px] h-px bg-current" />
                        <span v-if="!expandedKeys.includes(row.key)" class="absolute inset-y-[3px] start-[7px] w-px bg-current" />
                      </button>
                      <span v-else class="float-start me-2 mt-[2.5px] h-[17px] w-[17px]" />
                    </template>
                    <BodyCell :column="column" :record="row.record" :index="row.index" />
                  </td>
                </tr>
                <tr v-if="hasExpandColumn && row.level === 0 && expandedKeys.includes(row.key)" :class="fit('row', 'row')" :role="role('row')" data-part="expanded-row">
                  <td :colspan="totalColumns" :role="role('cell')" :class="[LINE, cellPadding, 'border-b bg-[color-mix(in_srgb,var(--color-ink)_2%,var(--color-surface))]', fit('cell-full', 'cell-full')]">
                    <ExpandedRow :record="row.record" :index="row.index" :level="row.level" />
                  </td>
                </tr>
              </template>
              <tr v-if="!rows.length && !skeletonOn" :class="fit('row', 'row')" :role="role('row')" data-part="empty-row">
                <td :colspan="totalColumns" :role="role('cell')" :class="[LINE, cellPadding, 'border-b text-center text-ink-faint', fit('cell-full', 'cell-full')]" data-part="empty">
                  <!-- The sideways-scroll placeholder box: the cell padding taken back, 16px of its own. -->
                  <div :class="scrollX !== undefined && scrollX !== false ? EMPTY_SCROLL_BOX[size] ?? EMPTY_SCROLL_BOX.large : ''">
                    <slot name="emptyText">
                      <template v-if="locale?.emptyText">{{ locale.emptyText }}</template>
                      <IEmpty v-else simple class="my-8" />
                    </slot>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </ISpin>
    <IPagination
      v-if="paginationShown && pageState"
      :class="['mt-4 flex', paginationAlign]"
      :model-value="pageState.current"
      :page-size="pageState.pageSize"
      :total="pageState.total"
      :size="paginationSize"
      :show-size-changer="pageState.showSizeChanger"
      :page-size-options="pageState.pageSizeOptions"
      :keep-on-resize="pageState.keepOnResize"
      :show-total="pageState.showTotal"
      :show-less-items="pageState.showLessItems"
      :simple="pageState.simple"
      :disabled="pageState.disabled"
      @change="changePage"
    />
  </div>
</template>
