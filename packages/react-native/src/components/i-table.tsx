import { cellValue, nextSortOrder, pageRecords, rowKeyOf, sortRecords, type RowKey, type SortOrder } from '@ispa-tech/element-core/table'
import type { NamePath } from '@ispa-tech/element-core/validate'
import { useState, type ReactNode } from 'react'
import { Animated, I18nManager, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { CheckMark } from '../foundation/check-mark'
import { FieldContext } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { Content } from '../foundation/text'
import { FocusRing, Touch } from '../foundation/touch'
import { fade, over } from '../theme/color'
import { textStyle } from '../theme/theme'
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
  /** Points, or a percentage of the width of the table. Without one the column shares what is left. */
  width?: number | string
  /** One line, cut with an ellipsis. */
  ellipsis?: boolean
  /** The first column stays when the table scrolls sideways. Not in a right to left layout. */
  fixed?: boolean | 'left'
  /** A function sorts the rows here; `true` only reports, for a server that sorts. */
  sorter?: boolean | ((a: Row, b: Row) => number)
}

export interface ITableSorter {
  columnKey?: string
  field?: NamePath
  order: SortOrder
}

export interface ITableProps<Row> {
  columns: Array<ITableColumn<Row>>
  dataSource?: Row[]
  /** A field of the record, or a function. */
  rowKey?: RowKey<Row>
  /** `large`, `middle` or `small`: the room in the cells. Left out, it is `middle`. */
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
  /**
   * `auto` draws the rows as cards of labels and values where the table is less than 600 wide. Cards have no headers and so no sorting:
   * use `table` where sorting matters on a phone.
   */
  layout?: 'auto' | 'table' | 'cards'
  /** A press on a row or a card, outside its checkbox. Its cells are then one stop for a screen reader. */
  onRowPress?: (record: Row, index: number) => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

// The narrowest share of a column without a width, and the column of the checkboxes.
const SHARE = 104
const CHOICE = 56
const PADDING: Record<string, { paddingHorizontal: number; paddingVertical: number }> = {
  small: { paddingHorizontal: 8, paddingVertical: 8 },
  middle: { paddingHorizontal: 10, paddingVertical: 12 },
  large: { paddingHorizontal: 16, paddingVertical: 16 },
}
const SIDES = { left: 'flex-start', center: 'center', right: 'flex-end' } as const

const keyOf = <Row,>(column: ITableColumn<Row>, index: number) => column.key ?? (column.dataIndex === undefined ? String(index) : String(column.dataIndex))
const textOf = (value: unknown) => (value === null || value === undefined || typeof value === 'object' ? null : String(value))

/**
 * Table of records from a list of columns, with sorting by a press on a header, row selection, pages, a loading ring and an empty state.
 * Below 600 wide the rows are cards; as a table, columns that are wider together than the page scroll sideways. It draws every row of one page, so long data belongs in pages.
 *
 * Contract: packages/contracts/components/table.md
 */
export function ITable<Row>({
  columns, dataSource = [], rowKey = 'key', size = 'middle', loading = false, rowSelection, pagination, onChange, emptyText, layout = 'auto', onRowPress, style, testID,
}: ITableProps<Row>) {
  const { theme, t } = useIspaConfig()
  const c = theme.colors
  const { fontScale, width: screen } = useWindowDimensions()
  const [available, setAvailable] = useState(0)
  // Until the table is measured the window says which layout it is, so that a phone does not show a table first.
  const cards = layout === 'cards' || (layout === 'auto' && (available || screen) < 600)
  const [scrollX] = useState(() => new Animated.Value(0))
  const [sort, setSort] = useState<{ key: string; order: SortOrder }>({ key: '', order: null })
  const given = pagination || {}
  const [ownPage, setOwnPage] = useState(given.defaultCurrent ?? 1)
  const [ownSize, setOwnSize] = useState(given.defaultPageSize ?? 10)
  const [ownChosen, setOwnChosen] = useState<Array<string | number>>([])

  const total = given.total ?? dataSource.length
  const pageSize = given.pageSize ?? ownSize
  const current = Math.min(given.current ?? ownPage, Math.max(1, Math.ceil(total / pageSize)))
  // A row without the key field is known by its place; a server page starts further on than its records.
  const before = pagination !== false && total > dataSource.length ? (current - 1) * pageSize : 0
  const keys = new Map(dataSource.map((record, i) => [record, rowKeyOf(record, i, rowKey, before + i)]))
  const sorter = columns.find((column, i) => keyOf(column, i) === sort.key)?.sorter
  const sorted = sortRecords(dataSource, typeof sorter === 'function' ? sorter : undefined, sort.order)
  const rows = pageRecords(sorted, pagination === false ? false : { current, pageSize, total: given.total })

  const chosen = rowSelection?.selectedRowKeys ?? ownChosen
  const pageKeys = rows.map((record) => keys.get(record)!)
  const marked = pageKeys.filter((key) => chosen.includes(key)).length
  const all = marked === 0 ? false : marked === pageKeys.length ? true : ('mixed' as const)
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
    setSort(next)
    report(current, pageSize, next)
  }

  // Large text makes the columns wider, not only taller.
  const scale = Math.max(1, fontScale)
  const box = rowSelection ? CHOICE : 0
  const asked = columns.map(({ width }) => {
    if (width === undefined) return undefined
    if (typeof width === 'number') return width * scale
    const n = parseFloat(width)
    if (Number.isNaN(n)) return undefined
    return width.endsWith('%') ? (available * n) / 100 : n * scale
  })
  const shares = asked.filter((width) => width === undefined).length
  const share = shares ? Math.max(SHARE * scale, (available - box - asked.reduce<number>((sum, width) => sum + (width ?? 0), 0)) / shares) : 0
  const widths = asked.map((width) => width ?? share)
  const wide = Math.max(available, widths.reduce((sum, width) => sum + width, box))
  // A fixed part that takes most of the page would leave nothing to scroll.
  const sticky = !I18nManager.isRTL && Boolean(columns[0]?.fixed) && wide > available && box + widths[0]! <= available * 0.7

  const padding = PADDING[size] ?? PADDING.middle!
  const headFill = over(fade(c.ink, 0.03), c.surface)
  const line = { borderBottomWidth: 1, borderColor: c.border }
  /** A cell of a fixed width. A fixed one moves along with the scrolling and so stays where it was. */
  const part = (width: number, fill: string, fixed: boolean, edge: boolean, content: ReactNode, cell?: ViewStyle, key?: string) => {
    const stays = sticky && fixed
    return (
      <Animated.View key={key} style={[{ width, justifyContent: 'center' }, cell, stays && { backgroundColor: fill, zIndex: 1, transform: [{ translateX: scrollX }] }]}>
        {content}
        {stays && edge && (
          <Animated.View
            style={{ position: 'absolute', top: 0, bottom: 0, end: 0, width: 1, backgroundColor: c.borderStrong, opacity: scrollX.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }) }}
          />
        )}
      </Animated.View>
    )
  }

  const check = (checked: boolean | 'mixed', label: string, onPress: () => void, value?: string, disabled?: boolean) => (
    <Touch
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityValue={value ? { text: value } : undefined}
      accessibilityState={{ checked, disabled: disabled || undefined }}
    >
      {({ active, focused }) => (
        <View style={{ alignItems: 'center' }}>
          <CheckMark checked={checked} disabled={disabled} active={active} focused={focused} />
        </View>
      )}
    </Touch>
  )

  // What is shared by a row of the table and a card.
  const content = (column: ITableColumn<Row>, row: Row, index: number, align = column.align) => {
    const value = cellValue(row, column.dataIndex)
    return (
      <Content numberOfLines={column.ellipsis ? 1 : undefined} style={{ ...textStyle(theme, 15, { tabular: column.align === 'right' }), textAlign: align, flexShrink: 1 }}>
        {column.render ? column.render(value, row, index) : textOf(value)}
      </Content>
    )
  }
  const selectAll = check(
    all,
    t('ispa.table.selectAll', 'Select all'),
    () => select(all === true ? chosen.filter((key) => !pageKeys.includes(key)) : [...new Set([...chosen, ...pageKeys])]),
    undefined,
    !pageKeys.length,
  )
  const rowCheck = (row: Row, key: string | number, selected: boolean) => {
    const first = columns[0] && textOf(cellValue(row, columns[0].dataIndex))
    return check(selected, t('ispa.table.selectRow', 'Select row'), () => select(selected ? chosen.filter((own) => own !== key) : [...chosen, key]), first ?? undefined)
  }
  /** What opens its record when there is `onRowPress`: the cells of a row or the values of a card. */
  const pressable = (row: Row, index: number, selected: boolean, fill: string, draw: (shown: string) => ReactNode) =>
    onRowPress ? (
      <Touch
        onPress={() => onRowPress(row, index)}
        style={{ flexGrow: 1, flexShrink: 1, justifyContent: 'flex-start' }}
        accessibilityRole="button"
        accessibilityState={{ selected: rowSelection ? selected : undefined }}
      >
        {({ active, focused }) => {
          const shown = active ? over(fade(c.ink, 0.05), fill) : fill
          return (
            <View style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'stretch', backgroundColor: shown }}>
              {draw(shown)}
              <FocusRing visible={focused} radius={6} gap={-4} />
            </View>
          )
        }}
      </Touch>
    ) : (
      draw(fill)
    )

  const card = (row: Row, index: number) => {
    const key = keys.get(row)!
    const selected = Boolean(rowSelection) && chosen.includes(key)
    const fill = selected ? over(c.primarySoft, c.surface) : c.surface
    return (
      <View
        key={key}
        style={{ flexDirection: 'row', alignItems: 'flex-start', overflow: 'hidden', backgroundColor: fill, borderWidth: 1, borderColor: selected ? c.primary : c.border, borderRadius: theme.cardRadius }}
      >
        {rowSelection && <View style={{ width: theme.tapTarget }}>{rowCheck(row, key, selected)}</View>}
        <View style={{ flex: 1, alignSelf: 'stretch' }}>
          {pressable(row, index, selected, fill, () => (
            <View style={{ flex: 1, minHeight: 48, gap: 6, paddingVertical: 12, paddingStart: rowSelection ? 4 : 12, paddingEnd: 12 }}>
              {columns.map((column, i) => (
                // A label and its value are read together. What the app draws itself may hold controls, which have to stay reachable.
                <View key={keyOf(column, i)} accessible={!onRowPress && !column.render} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 }}>
                  <Content style={{ ...textStyle(theme, 14, { color: 'inkMuted', height: 1.5 }), flexShrink: 1 }}>{column.title}</Content>
                  {content(column, row, index, undefined)}
                </View>
              ))}
            </View>
          ))}
        </View>
      </View>
    )
  }

  const header = (
    <View style={[{ flexDirection: 'row', alignItems: 'stretch', backgroundColor: headFill }, line]}>
      {rowSelection && part(CHOICE, headFill, true, false, selectAll)}
      {columns.map((column, i) => {
        const key = keyOf(column, i)
        const order = sort.key === key ? sort.order : null
        const side = SIDES[column.align ?? 'left']
        const title = (
          <Content style={{ ...textStyle(theme, 14, { weight: '600' }), textAlign: column.align, flexShrink: 1 }}>{column.title}</Content>
        )
        if (!column.sorter)
          return part(
            widths[i]!, headFill, i === 0, true,
            <View accessible accessibilityRole="header" style={[padding, { minHeight: 48, justifyContent: 'center', alignItems: side }]}>
              {title}
            </View>,
            undefined, key,
          )
        // What the next press does also tells how the column is sorted now.
        const next = nextSortOrder(order)
        const hint =
          next === 'ascend'
            ? t('ispa.table.sortAsc', 'Click to sort ascending')
            : next === 'descend'
              ? t('ispa.table.sortDesc', 'Click to sort descending')
              : t('ispa.table.cancelSort', 'Click to cancel sorting')
        return part(
          widths[i]!, headFill, i === 0, true,
          <Touch onPress={() => toggleSort(key)} style={{ flexGrow: 1 }} accessibilityRole="button" accessibilityHint={hint} accessibilityState={{ selected: order !== null }}>
            {({ active, focused }) => (
              <View style={[padding, { flexGrow: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: side, gap: 4 }]}>
                {(active || order !== null) && <View style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: fade(c.ink, active ? 0.06 : 0.04) }} />}
                {title}
                <View style={{ flexShrink: 0 }}>
                  <IIcon icon={order === null ? icons.sort : order === 'ascend' ? icons.arrowUp : icons.arrowDown} size={14} color={order === null ? c.inkFaint : c.primaryInk} />
                </View>
                <FocusRing visible={focused} radius={4} gap={-4} />
              </View>
            )}
          </Touch>,
          undefined, key,
        )
      })}
    </View>
  )

  const record = (row: Row, index: number) => {
    const key = keys.get(row)!
    const selected = Boolean(rowSelection) && chosen.includes(key)
    const fill = selected ? over(c.primarySoft, c.surface) : c.surface
    const cells = (shown: string) =>
      columns.map((column, i) =>
        part(widths[i]!, shown, i === 0, true, content(column, row, index), { ...padding, alignItems: SIDES[column.align ?? 'left'] }, keyOf(column, i)),
      )
    return (
      <View key={key} style={[{ flexDirection: 'row', alignItems: 'stretch', minHeight: rowSelection || onRowPress ? 48 : 0, backgroundColor: fill }, line]}>
        {rowSelection && part(CHOICE, fill, true, false, rowCheck(row, key, selected))}
        {pressable(row, index, selected, fill, cells)}
      </View>
    )
  }

  // While the first records load there is nothing to say yet.
  const empty = !rows.length && (
    <View style={{ minHeight: 150, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
      {loading ? null : emptyText ? <Content style={textStyle(theme, 15, { color: 'inkMuted' })}>{emptyText}</Content> : <IEmpty simple />}
    </View>
  )

  return (
    <FieldContext.Provider value={null}>
      <View testID={testID} style={[{ alignSelf: 'stretch' }, style]}>
        <ISpin spinning={loading}>
          <View onLayout={(event) => setAvailable(event.nativeEvent.layout.width)} style={!cards && { backgroundColor: c.surface }}>
            {cards ? (
              <View style={{ gap: 8 }}>
                {rowSelection && rows.length > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: theme.tapTarget }}>{selectAll}</View>
                    {/* The checkbox says it already. */}
                    <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[textStyle(theme, 15, { color: 'inkMuted' }), { flex: 1 }]}>
                      {t('ispa.table.selectAll', 'Select all')}
                    </Text>
                  </View>
                )}
                {rows.map(card)}
              </View>
            ) : (
              <Animated.ScrollView
                horizontal
                bounces={false}
                overScrollMode="never"
                scrollEventThrottle={16}
                onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
              >
                <View style={{ width: wide || undefined }}>
                  {header}
                  {rows.map(record)}
                </View>
              </Animated.ScrollView>
            )}
            {empty}
          </View>
        </ISpin>
        {pagination !== false && total > 0 && (total > pageSize || given.showSizeChanger) && (
          <IPagination
            {...given}
            style={[{ marginTop: 16, justifyContent: 'flex-end' }, given.style]}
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
      </View>
    </FieldContext.Provider>
  )
}
