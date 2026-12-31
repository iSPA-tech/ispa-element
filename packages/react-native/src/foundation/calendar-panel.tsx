import { addDays, addMonths, addYears, compareDay, dayKey, formatDate, isSameDay, monthGrid, monthNames, quarterOf, startOfDay, weekdayNames, type Picker } from '@ispa-tech/element-core/calendar'
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react'
import { AccessibilityInfo, I18nManager, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { IButton } from '../components/i-button'
import { useIspaConfig } from '../config'
import { textStyle } from '../theme/theme'
import { fade } from '../theme/color'
import { createDrag } from './drag'
import { IIcon } from './icon'
import { icons, type IspaIconData } from './icons'
import { Panel, Sheet } from './panel'
import { FocusRing, IconButton, Touch } from './touch'

export const validDate = (date: Date | null | undefined): Date | null => (date && !Number.isNaN(date.getTime()) ? new Date(date) : null)
/** The day of `day` with the time of day of `time`, or midnight. */
export const atTime = (day: Date, time: Date | null) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), time?.getHours() ?? 0, time?.getMinutes() ?? 0, time?.getSeconds() ?? 0)

export const DATE_FORMATS: Record<Picker, string> = { date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY' }

/** The open state of a picker's sheet. `opening` is a new number each time, so that the content starts afresh. */
export function useSheet(onOpenChange?: (open: boolean) => void) {
  const [state, setState] = useState({ open: false, opening: 0 })
  return {
    ...state,
    show: () => {
      setState((s) => ({ open: true, opening: s.opening + 1 }))
      onOpenChange?.(true)
    },
    close: () => {
      setState((s) => ({ ...s, open: false }))
      onOpenChange?.(false)
    },
  }
}

export interface PickerSheetProps {
  open: boolean
  onClose: () => void
  title: string
  /** The quiet button under the picker, at the start. */
  start?: ReactNode
  /** The confirming button, at the end. */
  end?: ReactNode
  children: ReactNode
}

/** The sheet from the bottom in which a picker opens. */
export function PickerSheet({ open, onClose, title, start, end, children }: PickerSheetProps) {
  const footer = (start || end) && (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: start ? 'space-between' : 'flex-end', columnGap: 8 }}>
      {start}
      {end}
    </View>
  )
  return (
    <Panel open={open} onClose={onClose} label={title}>
      <Sheet title={title} onClose={onClose} padding={12} footer={footer || undefined}>
        {children}
      </Sheet>
    </Panel>
  )
}

/** Whether the calendar has no cell to choose for a preset: a month, quarter or year is asked for by its first day. */
export function presetBlocked(picker: Picker, date: Date, disabledDate?: (date: Date) => boolean) {
  if (!validDate(date)) return true
  const month = picker === 'month' ? date.getMonth() : picker === 'quarter' ? quarterOf(date) * 3 - 3 : 0
  return disabledDate?.(picker === 'date' || picker === 'week' ? startOfDay(date) : new Date(date.getFullYear(), month, 1)) === true
}

/** Quick choices above a picker. One that is `blocked` cannot be pressed. */
export function Presets<T>({ presets, blocked, onPick }: { presets: Array<{ label: string; value: T }>; blocked: (value: T) => boolean; onPick: (value: T) => void }) {
  const { t } = useIspaConfig()
  if (presets.length === 0) return null
  return (
    <View accessibilityLabel={t('ispa.datepicker.presets', 'Presets')} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, paddingBottom: 8 }}>
      {presets.map((preset) => (
        <IButton key={preset.label} size="sm" disabled={blocked(preset.value)} style={{ maxWidth: '100%' }} onPress={() => onPick(preset.value)}>
          {preset.label}
        </IButton>
      ))}
    </View>
  )
}

const ARROW: IspaIconData = { path: 'M3 10h14M12 5l5 5-5 5', stroke: 1.5 }

export interface RangeTextProps {
  texts: [string, string]
  /** Which of the two is a placeholder. */
  empty: [boolean, boolean]
  separator?: ReactNode
  disabled: boolean
  fontSize: number
  iconSize: number
}

/** The two values in the field of a range. They go under each other where the field is too narrow for them. */
export function RangeText({ texts, empty, separator, disabled, fontSize, iconSize }: RangeTextProps) {
  const { theme } = useIspaConfig()
  const text = (end: 0 | 1) => <Text style={[textStyle(theme, fontSize, { color: empty[end] || disabled ? 'inkFaint' : 'ink' }), { flexShrink: 1 }]}>{texts[end]}</Text>
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8 }}>
      {text(0)}
      {typeof separator === 'string' && separator ? (
        <Text style={textStyle(theme, fontSize, { color: 'inkFaint' })}>{separator}</Text>
      ) : (
        separator || (
          <View style={{ transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] }}>
            <IIcon icon={ARROW} size={iconSize} color={theme.colors.inkFaint} />
          </View>
        )
      )}
      {text(1)}
    </View>
  )
}

export interface RangeTabsProps {
  names: [string, string]
  values: [string | null, string | null]
  /** 0 the start, 1 the end. */
  active: 0 | 1
  off: [boolean, boolean]
  onSelect: (end: 0 | 1) => void
}

/** The start and the end of a range, as two tabs above what changes them. */
export function RangeTabs({ names, values, active, off, onSelect }: RangeTabsProps) {
  const { theme } = useIspaConfig()
  const { fontScale } = useWindowDimensions()
  const c = theme.colors
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 }}>
      {([0, 1] as const).map((end) => (
        <Touch
          key={end}
          onPress={() => onSelect(end)}
          disabled={off[end]}
          style={{ flexGrow: 1, flexShrink: 1, flexBasis: 130 * fontScale }}
          accessibilityRole="button"
          accessibilityLabel={names[end]}
          accessibilityValue={{ text: values[end] ?? '' }}
          accessibilityState={{ selected: active === end, disabled: off[end] || undefined }}
        >
          {({ focused }) => (
            <View
              style={{
                flexGrow: 1,
                minHeight: 56,
                justifyContent: 'center',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: theme.radius,
                borderWidth: active === end ? 2 : 1,
                borderColor: active === end ? c.primary : c.borderStrong,
                backgroundColor: active === end ? c.primarySoft : 'transparent',
              }}
            >
              <Text style={textStyle(theme, 13, { color: active === end ? 'primaryInk' : 'inkMuted', height: 1.3 })}>{names[end]}</Text>
              <Text style={textStyle(theme, 16, { weight: '600', color: off[end] ? 'inkFaint' : 'ink', tabular: true })}>{values[end] ?? '—'}</Text>
              <FocusRing visible={focused} radius={theme.radius} gap={0} />
            </View>
          )}
        </Touch>
      ))}
    </View>
  )
}

type Mode = 'days' | 'months' | 'years'

export interface CalendarPanelProps {
  picker: Picker
  /** The month it opens on. */
  initial: Date
  selected?: Date | null
  rangeStart?: Date | null
  rangeEnd?: Date | null
  disabledDate?: (date: Date) => boolean
  locale: string
  /** 0 Sunday to 6 Saturday. */
  weekStart: number
  /** A day, or the first day of the week, month, quarter or year of the picker. */
  onPick: (date: Date) => void
}

/** A month of days, with grids of months (or quarters) and years behind its title. It owns the month it shows, not the value. */
export function CalendarPanel({ picker, initial, selected, rangeStart, rangeEnd, disabledDate, locale, weekStart, onPick }: CalendarPanelProps) {
  const { theme, t } = useIspaConfig()
  const c = theme.colors
  const { fontScale } = useWindowDimensions()
  const [view, setView] = useState(initial)
  const [mode, setMode] = useState<Mode>(picker === 'year' ? 'years' : picker === 'month' || picker === 'quarter' ? 'months' : 'days')
  const [width, setWidth] = useState(0)
  const year = view.getFullYear()
  const month = view.getMonth()
  const firstYear = Math.floor(year / 10) * 10 - 1
  const rtl = I18nManager.isRTL
  const blocked = (date: Date) => disabledDate?.(date) === true

  /** One page back or on: a month of days, a year of months, ten years. */
  const step = (by: number) => setView((from) => (mode === 'days' ? addMonths(from, by) : addYears(from, mode === 'years' ? by * 10 : by)))
  const swipe = useMemo(
    () =>
      createDrag({
        starts: (g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onEnd: (g) => {
          if (Math.abs(g.dx) < 40) return
          const by = g.dx < 0 !== rtl ? 1 : -1
          setView((from) => (mode === 'days' ? addMonths(from, by) : addYears(from, mode === 'years' ? by * 10 : by)))
        },
      }),
    [mode, rtl],
  )

  const title = mode === 'days' ? `${monthNames(locale)[month]} ${year}` : mode === 'months' ? String(year) : `${firstYear + 1} - ${firstYear + 10}`
  const announced = useRef(title)
  useEffect(() => {
    if (announced.current === title) return
    announced.current = title
    AccessibilityInfo.announceForAccessibility(title)
  }, [title])

  // --- header
  // A narrow sheet or large text leaves no room for the year arrows beside the month arrows; the year button reaches any year.
  const jumps = mode !== 'days' || width === 0 || width >= 330 * fontScale
  const arrow = (icon: IspaIconData, label: string, onPress: () => void) => <IconButton icon={icon} label={label} size={36} target={{ width: 44, height: 48 }} onPress={onPress} />
  const heading = (text: string, label: string, to: Mode) => (
    <Touch onPress={() => setMode(to)} accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text }}>
      {({ active, focused }) => (
        <View style={{ alignSelf: 'center', padding: 6, borderRadius: theme.radius, backgroundColor: active ? fade(c.ink, 0.08) : 'transparent' }}>
          <Text style={[textStyle(theme, 16, { weight: '600' }), { textAlign: 'center' }]}>{text}</Text>
          <FocusRing visible={focused} radius={theme.radius} gap={0} />
        </View>
      )}
    </Touch>
  )
  const decade = mode === 'years'
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {jumps &&
        arrow(rtl ? icons.chevronsRight : icons.chevronsLeft, decade ? t('ispa.datepicker.previous_decade', 'Previous decade') : t('ispa.datepicker.previous_year', 'Previous year'), () =>
          step(mode === 'days' ? -12 : -1),
        )}
      {mode === 'days' && arrow(rtl ? icons.chevronRight : icons.chevronLeft, t('ispa.datepicker.previous_month', 'Previous month'), () => step(-1))}
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
        {mode === 'days' && heading(monthNames(locale)[month]!, t('ispa.datepicker.choose_month', 'Choose a month'), 'months')}
        {decade ? (
          <Text style={[textStyle(theme, 16, { weight: '600' }), { paddingVertical: 12, textAlign: 'center' }]}>{title}</Text>
        ) : (
          heading(String(year), t('ispa.datepicker.choose_year', 'Choose a year'), 'years')
        )}
      </View>
      {mode === 'days' && arrow(rtl ? icons.chevronLeft : icons.chevronRight, t('ispa.datepicker.next_month', 'Next month'), () => step(1))}
      {jumps &&
        arrow(rtl ? icons.chevronsLeft : icons.chevronsRight, decade ? t('ispa.datepicker.next_decade', 'Next decade') : t('ispa.datepicker.next_year', 'Next year'), () =>
          step(mode === 'days' ? 12 : 1),
        )}
    </View>
  )

  // --- days
  const days = () => {
    const grid = monthGrid(year, month + 1, weekStart)
    const full = new Intl.DateTimeFormat(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    const today = new Date()
    const names = weekdayNames(locale, weekStart, width > 0 && width / 7 < 44 * fontScale ? 'narrow' : 'short')
    const day = (date: Date) => {
      const first = !!rangeStart && isSameDay(date, rangeStart)
      const last = !!rangeEnd && isSameDay(date, rangeEnd)
      const between = !!rangeStart && !!rangeEnd && compareDay(date, rangeStart) >= 0 && compareDay(date, rangeEnd) <= 0
      const chosen = first || last || (!!selected && isSameDay(date, selected))
      const off = blocked(date)
      const now = isSameDay(date, today)
      const ink = chosen ? c.onPrimary : date.getMonth() !== month || off ? c.inkFaint : c.ink
      return (
        <Touch
          key={dayKey(date)}
          testID={`ispa-day-${dayKey(date)}`}
          disabled={off}
          target={{ width: 0, height: 48 }}
          style={{ flex: 1 }}
          onPress={() => onPick(picker === 'week' ? addDays(date, -((date.getDay() - weekStart + 7) % 7)) : date)}
          accessibilityRole="button"
          accessibilityLabel={now ? `${full.format(date)}, ${t('ispa.datepicker.today', 'Today')}` : full.format(date)}
          accessibilityState={{ selected: chosen || between, disabled: off || undefined }}
        >
          {({ active, focused }) => (
            <View style={{ minHeight: 48, justifyContent: 'center' }}>
              {between && !(first && last) && <View style={{ position: 'absolute', top: 3, bottom: 3, start: first ? '50%' : 0, end: last ? '50%' : 0, backgroundColor: c.primarySoft }} />}
              <View
                style={{
                  alignSelf: 'center',
                  width: '100%',
                  maxWidth: Math.max(44, 28 * fontScale),
                  minHeight: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: theme.radius,
                  borderWidth: now ? 1.5 : 0,
                  borderColor: c.primary,
                  backgroundColor: chosen ? c.primary : active ? fade(c.ink, 0.08) : 'transparent',
                }}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.5}
                  style={[textStyle(theme, 16, { weight: chosen || now ? '600' : '400', color: ink, tabular: true }), off && { textDecorationLine: 'line-through' }]}
                >
                  {date.getDate()}
                </Text>
                <FocusRing visible={focused} radius={theme.radius} gap={0} />
              </View>
            </View>
          )}
        </Touch>
      )
    }
    return (
      <View>
        <View style={{ flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {names.map((name, i) => (
            <View key={i} style={{ flex: 1, minHeight: 32, alignItems: 'center', justifyContent: 'center' }}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={textStyle(theme, 13, { weight: '500', color: 'inkFaint' })}>
                {name}
              </Text>
            </View>
          ))}
        </View>
        {[0, 1, 2, 3, 4, 5].map((week) => (
          <View key={week} style={{ flexDirection: 'row' }}>
            {grid.slice(week * 7, week * 7 + 7).map(day)}
          </View>
        ))}
      </View>
    )
  }

  // --- months, quarters, years
  const cells = () => {
    const years = mode === 'years'
    const quarters = !years && picker === 'quarter'
    const list = years
      ? Array.from({ length: 12 }, (_, i) => ({ label: String(firstYear + i), date: new Date(firstYear + i, 0, 1), faint: i === 0 || i === 11 }))
      : quarters
        ? [0, 1, 2, 3].map((q) => ({ label: `Q${q + 1}`, date: new Date(year, q * 3, 1), faint: false }))
        : monthNames(locale, 'short').map((label, m) => ({ label, date: new Date(year, m, 1), faint: false }))
    const columns = quarters ? 2 : 3
    const cell = ({ label, date, faint }: (typeof list)[number]) => {
      // A month or a year on the way to a day is never blocked.
      const chooses = years ? picker === 'year' : picker === 'month' || picker === 'quarter'
      const off = chooses && blocked(date)
      const on = !!selected && selected.getFullYear() === date.getFullYear() && (years || (quarters ? quarterOf(selected) === quarterOf(date) : selected.getMonth() === date.getMonth()))
      return (
        <Touch
          key={label}
          disabled={off}
          target={{ width: 0, height: 56 }}
          style={{ flex: 1 }}
          onPress={() => {
            if (chooses) return onPick(date)
            setView((from) => (years ? addYears(from, date.getFullYear() - from.getFullYear()) : addMonths(from, date.getMonth() - from.getMonth())))
            setMode(years ? 'months' : 'days')
          }}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ selected: on, disabled: off || undefined }}
        >
          {({ active, focused }) => (
            <View style={{ minHeight: 56, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radius, backgroundColor: on ? c.primary : active ? fade(c.ink, 0.08) : 'transparent' }}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={textStyle(theme, 16, { weight: on ? '600' : '400', color: on ? c.onPrimary : faint || off ? c.inkFaint : c.ink, tabular: true })}>
                {label}
              </Text>
              <FocusRing visible={focused} radius={theme.radius} gap={0} />
            </View>
          )}
        </Touch>
      )
    }
    return (
      <View style={{ gap: 8, paddingTop: 8 }}>
        {Array.from({ length: list.length / columns }, (_, row) => (
          <View key={row} style={{ flexDirection: 'row', gap: 8 }}>
            {list.slice(row * columns, row * columns + columns).map(cell)}
          </View>
        ))}
      </View>
    )
  }

  return (
    <View {...swipe} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      {header}
      {mode === 'days' ? days() : cells()}
    </View>
  )
}

export interface TimeSpec {
  /** The columns come from its tokens: `HH:mm` has hours and minutes only. Text in [brackets] switches nothing on. */
  format: string
  use12Hours?: boolean
  hourStep?: number
  minuteStep?: number
  secondStep?: number
}

interface TimeColumn {
  name: 'hour' | 'minute' | 'second' | 'period'
  options: string[]
  index: number
  at: (index: number) => Date
}

const range = (count: number, step: number, first = 0) => Array.from({ length: Math.ceil(count / Math.max(1, step)) }, (_, i) => first + i * Math.max(1, step))
// The last option that is not after the value.
const indexIn = (options: number[], value: number) => Math.max(0, options.filter((option) => option <= value).length - 1)

function timeColumns({ format, use12Hours, hourStep = 1, minuteStep = 1, secondStep = 1 }: TimeSpec, time: Date): TimeColumn[] {
  const tokens = format.replace(/\[[^\]]*\]/g, '')
  const twelve = use12Hours || /[Aa]/.test(tokens)
  const [h, m, s] = [time.getHours(), time.getMinutes(), time.getSeconds()]
  const pm = h >= 12
  const make = (hour: number, minute: number, second: number) => new Date(time.getFullYear(), time.getMonth(), time.getDate(), hour, minute, second)
  const column = (name: TimeColumn['name'], values: number[], value: number, at: (chosen: number) => Date): TimeColumn => ({
    name,
    options: values.map((v) => String(v).padStart(2, '0')),
    index: indexIn(values, value),
    at: (i) => at(values[i]!),
  })
  const columns: TimeColumn[] = []
  if (/[Hh]/.test(tokens)) columns.push(column('hour', twelve ? range(12, hourStep, 1) : range(24, hourStep), twelve ? h % 12 || 12 : h, (v) => make(twelve ? (v % 12) + (pm ? 12 : 0) : v, m, s)))
  if (/m/.test(tokens)) columns.push(column('minute', range(60, minuteStep), m, (v) => make(h, v, s)))
  if (/s/.test(tokens)) columns.push(column('second', range(60, secondStep), s, (v) => make(h, m, v)))
  if (twelve) columns.push({ name: 'period', options: ['AM', 'PM'], index: pm ? 1 : 0, at: (i) => make((h % 12) + i * 12, m, s) })
  return columns
}

/** `time` as the columns can show it: moved down to the steps, without what has no column. */
export function snapTime(spec: TimeSpec, time: Date): Date {
  // AM or PM first, so that the hour keeps its half of the day.
  const half = (spec.use12Hours || /[Aa]/.test(spec.format.replace(/\[[^\]]*\]/g, ''))) && time.getHours() >= 12 ? 12 : 0
  let out = new Date(time.getFullYear(), time.getMonth(), time.getDate(), half)
  for (const name of ['hour', 'minute', 'second'] as const) {
    const from = timeColumns(spec, time).find((column) => column.name === name)
    const to = timeColumns(spec, out).find((column) => column.name === name)
    if (from && to) out = to.at(from.index)
  }
  return out
}

export interface WheelsRef {
  /** Takes what stands in the band also of a column that still turns, and gives the time; null when that changed nothing. */
  settle: () => Date | null
}

export interface TimeWheelsProps extends TimeSpec {
  ref?: Ref<WheelsRef>
  value: Date
  onChange: (value: Date) => void
  /** How many rows show; large text shows three. */
  rows?: number
}

/**
 * Columns for the hour, the minute, the second and AM or PM that turn under a band. A column reports only at rest, so ask `settle` before the
 * time is used, and give the columns a new `key` when they go on to another time: what still turns then reports to nobody.
 */
export function TimeWheels({ ref, value, onChange, rows = 5, ...spec }: TimeWheelsProps) {
  const { theme, t } = useIspaConfig()
  const { fontScale } = useWindowDimensions()
  const extent = Math.round(Math.max(44, 32 * fontScale))
  const shown = fontScale > 1.4 ? Math.min(rows, 3) : rows
  // Two columns can come to rest before the next render. Each changes its own part of this and leaves the part of the other.
  const latest = useRef(value)
  useEffect(() => void (latest.current = value), [value])
  const turned = (name: TimeColumn['name'], i: number) => {
    latest.current = timeColumns(spec, latest.current).find((column) => column.name === name)!.at(i)
    onChange(latest.current)
  }
  const wheels = useRef<Partial<Record<TimeColumn['name'], () => void>>>({})
  useImperativeHandle(ref, () => ({
    settle: () => {
      const before = latest.current
      for (const settle of Object.values(wheels.current)) settle()
      return latest.current === before ? null : latest.current
    },
  }))
  const labels = {
    hour: t('ispa.timepicker.hour', 'Hour'),
    minute: t('ispa.timepicker.minute', 'Minute'),
    second: t('ispa.timepicker.second', 'Second'),
    period: t('ispa.timepicker.period', 'AM or PM'),
  }
  return (
    <View style={{ height: extent * shown }}>
      <View style={{ position: 'absolute', start: 0, end: 0, top: (extent * (shown - 1)) / 2, height: extent, borderRadius: theme.radius, backgroundColor: theme.colors.primarySoft }} />
      {/* A clock reads from left to right in every language. */}
      <View style={{ flexDirection: 'row', direction: 'ltr' }}>
        {timeColumns(spec, value).map((column) => (
          <Wheel key={column.name} label={labels[column.name]} options={column.options} index={column.index} extent={extent} rows={shown} settles={(settle) => void (wheels.current[column.name] = settle)} onChange={(i) => turned(column.name, i)} />
        ))}
      </View>
    </View>
  )
}

interface WheelProps {
  label: string
  options: string[]
  index: number
  extent: number
  rows: number
  /** Gets what makes the column report the row in the band now. */
  settles: (settle: () => void) => void
  onChange: (index: number) => void
}

function Wheel({ label, options, index, extent, rows, settles, onChange }: WheelProps) {
  const { theme, reducedMotion } = useIspaConfig()
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const offset = useRef(index * extent)
  const dragging = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const latest = useRef({ index, extent, count: options.length, onChange })
  useEffect(() => void (latest.current = { index, extent, count: options.length, onChange }))
  useEffect(() => () => clearTimeout(timer.current), [])

  const turn = (to: number, animated: boolean) => scroll.current?.scrollTo({ y: to * extent, animated })
  // A value from outside (Now, the other end of a range) turns the column. A column that the finger turned is there already.
  useEffect(() => {
    if (dragging.current || Math.round(offset.current / extent) === index) return
    offset.current = index * extent
    scroll.current?.scrollTo({ y: index * extent, animated: false })
  }, [index, extent])

  /** Reports where the column came to rest. */
  const settle = () => {
    clearTimeout(timer.current)
    // Gone from the screen: its last event is about a time that is not shown any more.
    if (!scroll.current) return
    const now = latest.current
    const at = Math.max(0, Math.min(now.count - 1, Math.round(offset.current / now.extent)))
    if (at !== now.index) now.onChange(at)
  }
  useEffect(() => settles(settle))
  const soon = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(settle, 120)
  }
  const choose = (to: number) => {
    if (to >= 0 && to < options.length && to !== index) onChange(to)
  }

  return (
    <View
      style={{ flex: 1 }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: options[index] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) => choose(index + (nativeEvent.actionName === 'increment' ? 1 : -1))}
    >
      <ScrollView
        ref={scroll}
        testID={`ispa-wheel-${label}`}
        style={{ height: extent * rows }}
        contentContainerStyle={{ paddingVertical: (extent * (rows - 1)) / 2 }}
        contentOffset={{ x: 0, y: index * extent }}
        onContentSizeChange={() => turn(latest.current.index, false)}
        snapToInterval={extent}
        decelerationRate="fast"
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={({ nativeEvent }) => {
          offset.current = nativeEvent.contentOffset.y
          if (!dragging.current) soon()
        }}
        onScrollBeginDrag={() => {
          dragging.current = true
          clearTimeout(timer.current)
        }}
        onScrollEndDrag={() => {
          dragging.current = false
          soon()
        }}
        onMomentumScrollEnd={({ nativeEvent }) => {
          offset.current = nativeEvent.contentOffset.y
          settle()
        }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {options.map((option, i) => (
          <Touch key={option} target={{ width: 0, height: extent }} style={{ height: extent }} onPress={() => turn(i, !reducedMotion)} accessible={false}>
            {() => <Text style={[textStyle(theme, 20, { weight: i === index ? '600' : '400', color: i === index ? 'primaryInk' : 'inkMuted', tabular: true }), { textAlign: 'center' }]}>{option}</Text>}
          </Touch>
        ))}
      </ScrollView>
    </View>
  )
}
