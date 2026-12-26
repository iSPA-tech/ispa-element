import { cellValue, nextSortOrder, pageRecords, rowKeyOf, sortRecords, type RowKey, type SortOrder } from '@ispa-tech/element-core/table'
import type { NamePath } from '@ispa-tech/element-core/validate'
import { memo, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Animated, FlatList, I18nManager, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig, type IspaConfig } from '../config'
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
  /** Keep the array outside the component, or in a `useMemo`: a new one draws every row again. */
  columns: Array<ITableColumn<Row>>
  /** A row is drawn again when its record is a new object. */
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
  /**
   * The rows scroll by themselves in the height that the parent gives, under the header and above the pages, and only those near the ones in
   * sight are drawn. For long data, in a parent with a height of its own and not in a `ScrollView` that goes up and down.
   */
  scrolls?: boolean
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

/** The width that is there, and that of the columns. */
interface Shape {
  widths: number[]
  /** All columns together. */
  wide: number
  /** Whether the first column stays while the others scroll. */
  sticky: boolean
}

interface PartProps {
  config: IspaConfig
  width: number
  fill: string
  /** Moves along with the scrolling and so stays where it was. */
  stays?: boolean
  /** The line beside the part that stays, while there is something under it. */
  edge?: boolean
  scrollX: Animated.Value
  style?: ViewStyle
  children: ReactNode
}

/** A cell of the first columns, which can stay in place. */
const FirstPart = ({ config, width, fill, stays, edge, scrollX, style, children }: PartProps) => (
  <Animated.View style={[{ width, justifyContent: 'center' }, style, stays && { backgroundColor: fill, zIndex: 1, transform: [{ translateX: scrollX }] }]}>
    {children}
    {stays && edge && (
      <Animated.View
        style={{ position: 'absolute', top: 0, bottom: 0, end: 0, width: 1, backgroundColor: config.theme.colors.borderStrong, opacity: scrollX.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }) }}
      />
    )}
  </Animated.View>
)

interface ChoiceProps {
  checked: boolean | 'mixed'
  label: string
  value?: string
  disabled?: boolean
  onPress: () => void
}

function Choice({ checked, label, value, disabled, onPress }: ChoiceProps) {
  return (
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
}

/** What a row of the table and a card are drawn from. A press draws again only the rows for which one of these is another one than before. */
interface RowProps<Row> {
  row: Row
  index: number
  id: string | number
  columns: Array<ITableColumn<Row>>
  /** Undefined in a table without a selection. */
  selected: boolean | undefined
  presses: boolean
  /** What a press does now. The row reads it when it is pressed, so that a new callback of the app does not draw it again. */
  on: RefObject<{ choose: (id: string | number, selected: boolean) => void; onRowPress: ITableProps<Row>['onRowPress'] }>
}

/** The parts of a row get its config, so that a row reads it once. */
type Drawn<Props> = Props & { config: IspaConfig }

function RowChoice<Row>({ config: { t }, row, id, columns, selected = false, on }: Drawn<RowProps<Row>>) {
  const first = columns[0] && textOf(cellValue(row, columns[0].dataIndex))
  return <Choice checked={selected} label={t('ispa.table.selectRow', 'Select row')} value={first ?? undefined} onPress={() => on.current.choose(id, !selected)} />
}

/** What opens its record when there is `onRowPress`: the cells of a row or the values of a card. */
function RowPress<Row>({ config: { theme }, row, index, selected, presses, on, fill, children }: Drawn<RowProps<Row>> & { fill: string; children: (shown: string) => ReactNode }) {
  if (!presses) return children(fill)
  return (
    <Touch
      onPress={() => on.current.onRowPress?.(row, index)}
      style={{ flexGrow: 1, flexShrink: 1, justifyContent: 'flex-start' }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {({ active, focused }) => {
        const shown = active ? over(fade(theme.colors.ink, 0.05), fill) : fill
        return (
          <View style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'stretch', backgroundColor: shown }}>
            {children(shown)}
            <FocusRing visible={focused} radius={6} gap={-4} />
          </View>
        )
      }}
    </Touch>
  )
}

function Value<Row>({ config: { theme }, column, row, index, align }: Drawn<{ column: ITableColumn<Row>; row: Row; index: number; align?: ITableColumn<Row>['align'] }>) {
  const value = cellValue(row, column.dataIndex)
  return (
    <Content numberOfLines={column.ellipsis ? 1 : undefined} style={{ ...textStyle(theme, 15, { tabular: column.align === 'right' }), textAlign: align, flexShrink: 1 }}>
      {column.render ? column.render(value, row, index) : textOf(value)}
    </Content>
  )
}

const Card = memo(function Card<Row>(props: RowProps<Row>) {
  const { row, index, columns, selected, presses } = props
  const config = useIspaConfig()
  const { theme } = config
  const c = theme.colors
  const fill = selected ? over(c.primarySoft, c.surface) : c.surface
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'flex-start', overflow: 'hidden', backgroundColor: fill, borderWidth: 1, borderColor: selected ? c.primary : c.border, borderRadius: theme.cardRadius }}
    >
      {selected !== undefined && (
        <View style={{ width: theme.tapTarget }}>
          <RowChoice {...props} config={config} />
        </View>
      )}
      <View style={{ flex: 1, alignSelf: 'stretch' }}>
        <RowPress {...props} config={config} fill={fill}>
          {() => (
            // The width in the row of a pressed card. In the column of the others `flex: 1` would start from a height of 0 where the page does not scroll.
            <View style={{ ...(presses ? { flex: 1 } : { flexGrow: 1 }), minHeight: 48, gap: 6, paddingVertical: 12, paddingStart: selected === undefined ? 12 : 4, paddingEnd: 12 }}>
              {columns.map((column, i) => (
                // A label and its value are read together. What the app draws itself may hold controls, which have to stay reachable.
                <View key={keyOf(column, i)} accessible={!presses && !column.render} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 }}>
                  <Content style={{ ...textStyle(theme, 14, { color: 'inkMuted', height: 1.5 }), flexShrink: 1 }}>{column.title}</Content>
                  <Value config={config} column={column} row={row} index={index} />
                </View>
              ))}
            </View>
          )}
        </RowPress>
      </View>
    </View>
  )
}) as <Row>(props: RowProps<Row>) => ReactNode

const TableRow = memo(function TableRow<Row>({ shape, padding, scrollX, ...props }: RowProps<Row> & { shape: Shape; padding: ViewStyle; scrollX: Animated.Value }) {
  const { row, index, columns, selected, presses } = props
  const config = useIspaConfig()
  const c = config.theme.colors
  const fill = selected ? over(c.primarySoft, c.surface) : c.surface
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'stretch', minHeight: selected !== undefined || presses ? 48 : 0, backgroundColor: fill, borderBottomWidth: 1, borderColor: c.border }}
    >
      {selected !== undefined && (
        <FirstPart config={config} width={CHOICE} fill={fill} stays={shape.sticky} scrollX={scrollX}>
          <RowChoice {...props} config={config} />
        </FirstPart>
      )}
      <RowPress {...props} config={config} fill={fill}>
        {(shown) =>
          columns.map((column, i) => {
            const cell: ViewStyle = { ...padding, alignItems: SIDES[column.align ?? 'left'] }
            const value = <Value config={config} column={column} row={row} index={index} align={column.align} />
            return i === 0 ? (
              <FirstPart key={keyOf(column, i)} config={config} width={shape.widths[i]!} fill={shown} stays={shape.sticky} edge scrollX={scrollX} style={cell}>
                {value}
              </FirstPart>
            ) : (
              <View key={keyOf(column, i)} style={[{ width: shape.widths[i]!, justifyContent: 'center' }, cell]}>
                {value}
              </View>
            )
          })
        }
      </RowPress>
    </View>
  )
}) as <Row>(props: RowProps<Row> & { shape: Shape; padding: ViewStyle; scrollX: Animated.Value }) => ReactNode

const NO_ROWS: never[] = []
const Gap = () => <View style={{ height: 8 }} />
// Takes the height that the parent gives, and with a parent that gives none, that of the content.
const FILL: ViewStyle = { flexGrow: 1, flexShrink: 1 }

/**
 * Table of records from a list of columns, with sorting by a press on a header, row selection, pages, a loading ring and an empty state.
 * Below 600 wide the rows are cards; as a table, columns that are wider together than the page scroll sideways. It is as high as the rows of one page, so long data belongs in pages
 * or in a table that `scrolls`.
 *
 * Contract: packages/contracts/components/table.md
 */
export function ITable<Row>({
  columns, dataSource = NO_ROWS, rowKey = 'key', size = 'middle', loading = false, rowSelection, pagination, onChange, emptyText, layout = 'auto', onRowPress, scrolls = false, style, testID,
}: ITableProps<Row>) {
  const config = useIspaConfig()
  const { theme, t } = config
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
  const sorted = useMemo(() => sortRecords(dataSource, typeof sorter === 'function' ? sorter : undefined, sort.order), [dataSource, sorter, sort.order])
  const rows = pageRecords(sorted, pagination === false ? false : { current, pageSize, total: given.total })

  const chosen = rowSelection?.selectedRowKeys ?? ownChosen
  const picked = new Set(chosen)
  const pageKeys = rows.map((record) => keys.get(record)!)
  const marked = pageKeys.filter((key) => picked.has(key)).length
  const all = marked === 0 ? false : marked === pageKeys.length ? true : ('mixed' as const)
  function select(next: Array<string | number>) {
    const now = new Set(next)
    setOwnChosen(next)
    rowSelection?.onChange?.(next, dataSource.filter((record) => now.has(keys.get(record)!)))
  }
  function selectPage() {
    const page = new Set(pageKeys)
    select(all === true ? chosen.filter((key) => !page.has(key)) : [...new Set([...chosen, ...pageKeys])])
  }
  const choose = (id: string | number, selected: boolean) => select(selected ? [...chosen, id] : chosen.filter((own) => own !== id))
  const latest = useRef({ choose, onRowPress })
  useEffect(() => void (latest.current = { choose, onRowPress }))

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
  const shape = useMemo((): Shape => {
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
    return { widths, wide, sticky }
  }, [columns, available, scale, box])

  const padding = PADDING[size] ?? PADDING.middle!
  const headFill = over(fade(c.ink, 0.03), c.surface)
  const selectAll = <Choice checked={all} label={t('ispa.table.selectAll', 'Select all')} disabled={!pageKeys.length} onPress={selectPage} />
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'stretch', backgroundColor: headFill, borderBottomWidth: 1, borderColor: c.border }}>
      {rowSelection && (
        <FirstPart config={config} width={CHOICE} fill={headFill} stays={shape.sticky} scrollX={scrollX}>
          {selectAll}
        </FirstPart>
      )}
      {columns.map((column, i) => {
        const key = keyOf(column, i)
        const order = sort.key === key ? sort.order : null
        const side = SIDES[column.align ?? 'left']
        const title = (
          <Content style={{ ...textStyle(theme, 14, { weight: '600' }), textAlign: column.align, flexShrink: 1 }}>{column.title}</Content>
        )
        const part = (content: ReactNode) => (
          <FirstPart key={key} config={config} width={shape.widths[i]!} fill={headFill} stays={i === 0 && shape.sticky} edge scrollX={scrollX}>
            {content}
          </FirstPart>
        )
        if (!column.sorter)
          return part(
            <View accessible accessibilityRole="header" style={[padding, { minHeight: 48, justifyContent: 'center', alignItems: side }]}>
              {title}
            </View>,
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
        )
      })}
    </View>
  )

  const draw = (row: Row, index: number) => {
    const id = keys.get(row)!
    const props = { row, index, id, columns, selected: rowSelection && picked.has(id), presses: onRowPress !== undefined, on: latest }
    return cards ? <Card key={id} {...props} /> : <TableRow key={id} {...props} shape={shape} padding={padding} scrollX={scrollX} />
  }
  const body = !scrolls ? (
    rows.map(draw)
  ) : rows.length ? (
    <FlatList
      // Another page begins at the top.
      key={current}
      keyboardShouldPersistTaps="handled"
      data={rows}
      keyExtractor={(row) => String(keys.get(row))}
      renderItem={({ item, index }) => draw(item, index)}
      ItemSeparatorComponent={cards ? Gap : undefined}
      initialNumToRender={cards ? 10 : 20}
    />
  ) : null

  // While the first records load there is nothing to say yet.
  const empty = !rows.length && (
    <View style={{ minHeight: 150, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
      {loading ? null : emptyText ? <Content style={textStyle(theme, 15, { color: 'inkMuted' })}>{emptyText}</Content> : <IEmpty simple />}
    </View>
  )

  return (
    <FieldContext.Provider value={null}>
      <View testID={testID} style={[{ alignSelf: 'stretch' }, scrolls && FILL, style]}>
        <ISpin spinning={loading} style={scrolls && FILL}>
          <View onLayout={(event) => setAvailable(event.nativeEvent.layout.width)} style={[scrolls && FILL, !cards && { backgroundColor: c.surface }]}>
            {cards ? (
              <View style={[{ gap: 8 }, scrolls && rows.length > 0 && FILL]}>
                {rowSelection && rows.length > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: theme.tapTarget }}>{selectAll}</View>
                    {/* The checkbox says it already. */}
                    <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[textStyle(theme, 15, { color: 'inkMuted' }), { flex: 1 }]}>
                      {t('ispa.table.selectAll', 'Select all')}
                    </Text>
                  </View>
                )}
                {body}
              </View>
            ) : (
              <Animated.ScrollView
                horizontal
                keyboardShouldPersistTaps="handled"
                style={!rows.length && { flexGrow: 0 }}
                bounces={false}
                overScrollMode="never"
                scrollEventThrottle={16}
                onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
              >
                <View style={{ width: shape.wide || undefined }}>
                  {header}
                  {body}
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
