<script setup lang="ts">
import { addDays, addMonths, addYears, compareDay, dayKey, isSameDay, monthGrid, monthNames, moveDay, quarterOf, weekdayNames, type Picker } from '@ispa-tech/element-core'
import { computed, nextTick, ref, useId, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { focusSoon } from './focus'

// The calendar of the date and range pickers: a grid of days (WAI-ARIA grid pattern, one tab stop that roves with
// the arrow keys), and grids of months, quarters and years. It owns no value: it reports the day, month or year
// that was chosen and the date it is showing.

const props = defineProps({
  picker: { type: String as PropType<Picker>, default: 'date' },
  /** The date the grid shows and the cell that has the focus. */
  viewDate: { type: Date, required: true },
  selected: { type: Date as PropType<Date | null>, default: null },
  rangeStart: { type: Date as PropType<Date | null>, default: null },
  rangeEnd: { type: Date as PropType<Date | null>, default: null },
  /** The day under the pointer or the focus: with only a start, the range runs up to it. */
  hover: { type: Date as PropType<Date | null>, default: null },
  disabledDate: { type: Function as PropType<((date: Date) => boolean) | null>, default: null },
  locale: { type: String, default: 'en-US' },
  weekStart: { type: Number, default: 1 },
})
const emit = defineEmits<{ pick: [Date]; 'update:viewDate': [Date]; hover: [Date | null] }>()

const config = useIspaConfig()
const t = (key: string, fallback: string) => config.t(`ispa.datepicker.${key}`, fallback)
const headId = useId()
const root = ref<HTMLElement | null>(null)

type Mode = 'date' | 'month' | 'year'
const startMode = (): Mode => (props.picker === 'year' ? 'year' : props.picker === 'month' || props.picker === 'quarter' ? 'month' : 'date')
const mode = ref<Mode>(startMode())
watch(() => props.picker, () => (mode.value = startMode()))

const year = computed(() => props.viewDate.getFullYear())
const month = computed(() => props.viewDate.getMonth())
const months = computed(() => monthNames(props.locale))
const shortMonths = computed(() => monthNames(props.locale, 'short'))
const weekdays = computed(() => weekdayNames(props.locale, props.weekStart))
const weekdaysNarrow = computed(() => weekdayNames(props.locale, props.weekStart, 'narrow'))
const weekdaysLong = computed(() => weekdayNames(props.locale, props.weekStart, 'long'))
const fullDate = computed(() => new Intl.DateTimeFormat(props.locale, { dateStyle: 'full' }))
const today = new Date()

const go = (next: Date) => emit('update:viewDate', next)
async function focusCell() {
  await nextTick()
  focusSoon(() => root.value?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]'))
}
defineExpose({ focus: focusCell })

// --- days
const days = computed(() => monthGrid(year.value, month.value + 1, props.weekStart))
const rows = computed(() => Array.from({ length: 6 }, (_, i) => days.value.slice(i * 7, i * 7 + 7)))
const blocked = (d: Date) => props.disabledDate?.(d) === true
const bounds = computed<[Date, Date] | null>(() => {
  const start = props.rangeStart
  const end = props.rangeEnd ?? props.hover
  if (!start || !end) return null
  return compareDay(start, end) <= 0 ? [start, end] : [end, start]
})
const inRange = (d: Date) => !!bounds.value && compareDay(d, bounds.value[0]) >= 0 && compareDay(d, bounds.value[1]) <= 0
const isEdge = (d: Date) => !!bounds.value && (isSameDay(d, bounds.value[0]) || isSameDay(d, bounds.value[1]))

function dayKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (!blocked(props.viewDate)) emit('pick', props.viewDate)
    return
  }
  const next = moveDay(event, props.viewDate, props.weekStart)
  if (!next) return
  event.preventDefault()
  go(next)
  emit('hover', next)
  void focusCell()
}

// --- months, quarters, years
const quarter = computed(() => props.picker === 'quarter')
const cells = computed(() => {
  if (mode.value === 'year') {
    const first = Math.floor(year.value / 10) * 10 - 1
    return Array.from({ length: 12 }, (_, i) => ({ key: `y${first + i}`, label: String(first + i), attr: { 'data-year': String(first + i) }, date: new Date(first + i, month.value, 1), outside: i === 0 || i === 11 }))
  }
  if (quarter.value) {
    return [0, 1, 2, 3].map((q) => ({ key: `q${q}`, label: `Q${q + 1}`, attr: { 'data-quarter': `${year.value}-Q${q + 1}` }, date: new Date(year.value, q * 3, 1), outside: false }))
  }
  return Array.from({ length: 12 }, (_, i) => ({ key: `m${i}`, label: shortMonths.value[i]!, attr: { 'data-month': `${year.value}-${String(i + 1).padStart(2, '0')}` }, date: new Date(year.value, i, 1), outside: false }))
})
const cellFocused = (c: { date: Date }) => (mode.value === 'year' ? c.date.getFullYear() === year.value : quarter.value ? quarterOf(c.date) === quarterOf(props.viewDate) : c.date.getMonth() === month.value)
const cellSelected = (c: { date: Date }) => {
  const s = props.selected
  if (!s) return false
  if (mode.value === 'year') return s.getFullYear() === c.date.getFullYear()
  return s.getFullYear() === c.date.getFullYear() && (quarter.value ? quarterOf(s) === quarterOf(c.date) : s.getMonth() === c.date.getMonth())
}
// A month, quarter or year can be chosen unless the picker is for that unit and the page blocks its first day.
const cellBlocked = (c: { date: Date }) => {
  const own = (mode.value === 'year' && props.picker === 'year') || (mode.value === 'month' && (props.picker === 'month' || props.picker === 'quarter'))
  return own && blocked(c.date)
}

function activate(date: Date) {
  if (mode.value === 'year') {
    if (props.picker === 'year') emit('pick', new Date(date.getFullYear(), 0, 1))
    else {
      go(new Date(date.getFullYear(), month.value, Math.min(props.viewDate.getDate(), new Date(date.getFullYear(), month.value + 1, 0).getDate())))
      mode.value = 'month'
    }
  } else if (props.picker === 'month' || props.picker === 'quarter') emit('pick', date)
  else {
    go(addMonths(new Date(props.viewDate.getFullYear(), props.viewDate.getMonth(), props.viewDate.getDate()), date.getMonth() - month.value))
    mode.value = 'date'
  }
  void focusCell()
}
function gridKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    const c = cells.value.find(cellFocused)
    if (c && !cellBlocked(c)) activate(c.date)
    return
  }
  const years = mode.value === 'year'
  // One step is a year in the year grid, a quarter in the quarter grid and a month in the month grid; a row is three.
  const by = (n: number) => (years ? addYears(props.viewDate, n) : addMonths(props.viewDate, n * (quarter.value ? 3 : 1)))
  const row = quarter.value ? 1 : 3
  let next: Date | null = null
  if (event.key === 'ArrowLeft') next = by(-1)
  else if (event.key === 'ArrowRight') next = by(1)
  else if (event.key === 'ArrowUp') next = by(-row)
  else if (event.key === 'ArrowDown') next = by(row)
  else if (event.key === 'PageUp') next = addYears(props.viewDate, years ? -10 : -1)
  else if (event.key === 'PageDown') next = addYears(props.viewDate, years ? 10 : 1)
  if (!next) return
  event.preventDefault()
  go(next)
  void focusCell()
}

// --- header
/** The month and the year button open their grid. The button itself goes away, so a focus on it moves into the grid. */
function show(next: Mode) {
  mode.value = next
  if (root.value?.contains(document.activeElement)) void focusCell()
}
const prevYear = () => go(addYears(props.viewDate, mode.value === 'year' ? -10 : -1))
const nextYear = () => go(addYears(props.viewDate, mode.value === 'year' ? 10 : 1))
const decade = computed(() => `${Math.floor(year.value / 10) * 10} - ${Math.floor(year.value / 10) * 10 + 9}`)
const HEAD = 'flex size-8 cursor-pointer items-center justify-center rounded-md text-ink-muted outline-0 hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-focus'
const LABEL = 'cursor-pointer rounded-md px-2 py-1 text-sm font-semibold text-ink outline-0 hover:text-primary-ink focus-visible:outline-2 focus-visible:outline-focus'
const CELL = 'flex min-h-8 min-w-0 cursor-pointer items-center justify-center rounded-md text-ink outline-0 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus'
const dayClass = (d: Date) => [
  CELL,
  d.getMonth() !== month.value ? 'text-ink-faint' : null,
  inRange(d) ? 'bg-primary-soft' : null,
  props.selected && isSameDay(d, props.selected) || isEdge(d) ? 'bg-primary text-on-primary hover:bg-primary-hover' : null,
  isSameDay(d, today) ? 'inset-ring inset-ring-primary' : null,
  blocked(d) ? 'cursor-not-allowed text-ink-faint opacity-50 hover:bg-transparent' : null,
]
const cellClass = (c: { date: Date; outside: boolean }) => [
  CELL,
  'px-2',
  c.outside ? 'text-ink-faint' : null,
  cellSelected(c) ? 'bg-primary text-on-primary hover:bg-primary-hover' : null,
  cellBlocked(c) ? 'cursor-not-allowed text-ink-faint opacity-50 hover:bg-transparent' : null,
]
</script>

<template>
  <div ref="root" class="@container w-[min(17rem,calc(100vw-3.5rem))]" data-part="calendar" :data-mode="mode">
    <div class="mb-2 flex flex-wrap items-center justify-between gap-1">
      <span class="flex">
        <button type="button" :class="[HEAD, '@max-[16rem]:hidden']" :aria-label="mode === 'year' ? t('previous_decade', 'Previous decade') : t('previous_year', 'Previous year')" data-part="prev-year" @click="prevYear">
          <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 5l-5 5 5 5M15 5l-5 5 5 5" /></svg>
        </button>
        <button v-if="mode === 'date'" type="button" :class="HEAD" :aria-label="t('previous_month', 'Previous month')" data-part="prev-month" @click="go(addMonths(viewDate, -1))">
          <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5l-5 5 5 5" /></svg>
        </button>
      </span>
      <span :id="headId" class="flex min-w-0 flex-1 basis-32 items-center justify-center @max-[16rem]:order-last @max-[16rem]:basis-full" aria-live="polite">
        <template v-if="mode === 'date'">
          <button type="button" :class="LABEL" :aria-label="t('choose_month', 'Choose a month')" data-part="month" @click="show('month')">{{ months[month] }}</button>
          <button type="button" :class="LABEL" :aria-label="t('choose_year', 'Choose a year')" data-part="year" @click="show('year')">{{ year }}</button>
        </template>
        <button v-else-if="mode === 'month'" type="button" :class="LABEL" :aria-label="t('choose_year', 'Choose a year')" data-part="year" @click="show('year')">{{ year }}</button>
        <span v-else class="px-2 py-1 text-sm font-semibold text-ink" data-part="decade">{{ decade }}</span>
      </span>
      <span class="flex">
        <button v-if="mode === 'date'" type="button" :class="HEAD" :aria-label="t('next_month', 'Next month')" data-part="next-month" @click="go(addMonths(viewDate, 1))">
          <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5l5 5-5 5" /></svg>
        </button>
        <button type="button" :class="[HEAD, '@max-[16rem]:hidden']" :aria-label="mode === 'year' ? t('next_decade', 'Next decade') : t('next_year', 'Next year')" data-part="next-year" @click="nextYear">
          <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5l5 5-5 5M10 5l5 5-5 5" /></svg>
        </button>
      </span>
    </div>

    <div v-if="mode === 'date'" role="grid" :aria-labelledby="headId" class="grid gap-y-0.5" data-part="grid" @keydown="dayKeydown" @mouseleave="emit('hover', null)">
      <div role="row" class="grid grid-cols-7">
        <!-- Large text in a narrow panel shows the one-letter name: the short names would run into each other. -->
        <span v-for="(name, i) in weekdays" :key="i" role="columnheader" :aria-label="weekdaysLong[i]" class="flex min-h-8 min-w-0 items-center justify-center text-xs font-medium text-ink-faint">
          <span class="@max-[16rem]:hidden" data-part="weekday">{{ name }}</span>
          <span class="hidden @max-[16rem]:inline" aria-hidden="true">{{ weekdaysNarrow[i] }}</span>
        </span>
      </div>
      <div v-for="(row, r) in rows" :key="r" role="row" class="grid grid-cols-7 gap-y-0.5">
        <div
          v-for="d in row"
          :key="dayKey(d)"
          role="gridcell"
          :class="dayClass(d)"
          :data-date="dayKey(d)"
          :data-outside="d.getMonth() !== month ? 'true' : undefined"
          :data-in-range="inRange(d) ? 'true' : undefined"
          :data-range-edge="isEdge(d) ? 'true' : undefined"
          :tabindex="isSameDay(d, viewDate) ? 0 : -1"
          :aria-selected="selected && isSameDay(d, selected) ? 'true' : 'false'"
          :aria-disabled="blocked(d) ? 'true' : undefined"
          :aria-current="isSameDay(d, today) ? 'date' : undefined"
          :aria-label="fullDate.format(d)"
          @click="blocked(d) ? undefined : emit('pick', d)"
          @mouseenter="emit('hover', d)"
          @focus="emit('hover', d)"
        >{{ d.getDate() }}</div>
      </div>
    </div>

    <div v-else role="grid" :aria-labelledby="headId" class="grid gap-y-1" :class="quarter && mode === 'month' ? 'grid-cols-4' : 'grid-cols-3'" data-part="grid" @keydown="gridKeydown">
      <div
        v-for="c in cells"
        :key="c.key"
        role="gridcell"
        :class="cellClass(c)"
        v-bind="c.attr"
        :tabindex="cellFocused(c) ? 0 : -1"
        :aria-selected="cellSelected(c) ? 'true' : 'false'"
        :aria-disabled="cellBlocked(c) ? 'true' : undefined"
        @click="cellBlocked(c) ? undefined : activate(c.date)"
      >{{ c.label }}</div>
    </div>
  </div>
</template>
