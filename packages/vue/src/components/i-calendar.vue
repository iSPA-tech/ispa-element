<!--
  What it does: A month view of events. The grid always has six rows, so moving to another month never changes its height. Previous, next and today are links in Blade, so the month works with no script.
  How to use it: props month, events, weekStart, selectable, selected, maxEvents, today, monthParam; slots day, header-extra; events update:month, update:selected, select, event-click.
  Footprint: fluid, height fixed by six week rows: each row is h-12 below md and at least min-h-36 from md up; the list of days below md is extra and sits under the grid.
  Needs: none.
  Docs: https://element.ispa.tech/components/calendar
-->
<script setup lang="ts">
import { addMonths, calendarMonthGrid, dayKey, eventsByDay, eventTime, moveDay, safeHref, shiftCalendarMonth, todayKey, type MonthEvent } from '@ispa-tech/element-core'
import { computed, getCurrentInstance, nextTick, ref, useId, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ICalendar' })

const props = defineProps({
  /** `YYYY-MM`. Empty is the month of `today`. */
  month: { type: String, default: '' },
  /** `{ title, start, end?, href?, color? }`. `start` is `YYYY-MM-DD`, optionally with `T` or a space and `HH:MM`; `end` is the last day, inclusive. */
  events: { type: Array as PropType<MonthEvent[]>, default: () => [] },
  /** The first day of the week, 0 (Sunday) to 6. */
  weekStart: { type: Number, default: 1 },
  /** Dates become buttons with one tab stop and arrow-key moves. */
  selectable: { type: Boolean, default: false },
  /** The picked day, `YYYY-MM-DD`. */
  selected: { type: String, default: '' },
  /** Titles shown in a cell before "+N more". */
  maxEvents: { type: Number, default: 3 },
  /** Fixes "today" for a server render and for tests. Default: the real date. */
  today: { type: String, default: '' },
  /** Blade only: the query parameter of the previous, next and today links. The Vue adapter has no URL. */
  monthParam: { type: String, default: 'month' },
})

const emit = defineEmits<{
  'update:month': [value: string]
  'update:selected': [value: string]
  select: [date: string]
  'event-click': [event: MonthEvent]
}>()

const config = useIspaConfig()
const uid = useId()
const instance = getCurrentInstance()
// A title is a button only when the page listens for `event-click`.
const listening = computed(() => Boolean(instance?.vnode.props?.onEventClick))

const todayDate = computed(() => (/^\d{4}-\d{2}-\d{2}$/.test(props.today) ? props.today : todayKey()))
const asMonth = (value: string) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : todayDate.value.slice(0, 7))
const viewMonth = ref(asMonth(props.month))
watch(() => props.month, (value) => (viewMonth.value = asMonth(value)))
const chosen = ref(props.selected)
watch(() => props.selected, (value) => (chosen.value = value))
const focusDate = ref('')

const locale = computed(() => config.locale())
const text = (key: string, fallback: string, values: Record<string, string | number> = {}) =>
  Object.entries(values).reduce((out, [name, value]) => out.replaceAll(`{${name}}`, String(value)), config.t(`ispa.calendar.${key}`, fallback))
const utc = (date: string) => new Date(`${date}T00:00:00Z`)
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale.value, { ...options, timeZone: 'UTC' })

const dates = computed(() => calendarMonthGrid(viewMonth.value, props.weekStart, todayDate.value))
const byDay = computed(() => eventsByDay(props.events, dates.value))
const rows = computed(() => Array.from({ length: 6 }, (_, i) => dates.value.slice(i * 7, i * 7 + 7)))
const title = computed(() => format({ month: 'long', year: 'numeric' }).format(utc(`${viewMonth.value}-01`)))
const weekdays = computed(() => {
  const short = format({ weekday: 'short' })
  const long = format({ weekday: 'long' })
  return dates.value.slice(0, 7).map((date) => ({ date, short: short.format(utc(date)), long: long.format(utc(date)) }))
})
const dayLabel = (date: string) => format({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(utc(date))
const agendaLabel = (date: string) => format({ weekday: 'short', day: 'numeric' }).format(utc(date))
const dayNumber = (date: string) => String(Number(date.slice(8)))
const inMonth = (date: string) => date.startsWith(viewMonth.value)
const agenda = computed(() => dates.value.filter((date) => inMonth(date) && byDay.value[date]?.length))
const hidden = (date: string) => Math.max(0, (byDay.value[date]?.length ?? 0) - Math.max(0, props.maxEvents))
// The days whose "+N more" is open. Another month starts closed, so the grid keeps its height from month to month.
const opened = ref(new Set<string>())
watch(viewMonth, () => opened.value.clear())
const toggleDay = (date: string) => opened.value.delete(date) || opened.value.add(date)
/** What a cell lists: the first titles, then the "+N more" button (null), then the rest while it is open. */
function items(date: string): Array<MonthEvent | null> {
  const list = byDay.value[date] ?? []
  const first = Math.max(0, props.maxEvents)
  return [...list.slice(0, first), ...(hidden(date) ? [null] : []), ...(opened.value.has(date) ? list.slice(first) : [])]
}
const hrefOf = (event: MonthEvent) => safeHref(event.href)

const validHex = (color: string | undefined) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test((color ?? '').trim())
const dotStyle = (event: MonthEvent) => (validHex(event.color) ? { backgroundColor: event.color!.trim() } : undefined)

// The one tab stop: the focused date, else the selected one, else today, as long as it is in the shown month.
const tabStop = computed(() => [focusDate.value, chosen.value, todayDate.value].find((date) => date && inMonth(date) && dates.value.includes(date)) ?? `${viewMonth.value}-01`)

function setMonth(month: string) {
  if (month === viewMonth.value) return
  viewMonth.value = month
  emit('update:month', month)
}
const go = (delta: number) => setMonth(shiftCalendarMonth(viewMonth.value, delta, todayDate.value))
function goToday() {
  setMonth(todayDate.value.slice(0, 7))
  focusDate.value = todayDate.value
}

function pick(date: string) {
  focusDate.value = date
  chosen.value = date
  emit('update:selected', date)
  emit('select', date)
}

const local = (date: string) => new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8)))
const root = ref<HTMLElement | null>(null)
async function onKeydown(event: KeyboardEvent, date: string) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const target = event.key === 'PageUp' || event.key === 'PageDown' ? dayKey(addMonths(local(date), event.key === 'PageUp' ? -1 : 1)) : moveDay(event, local(date), props.weekStart)
  const next = typeof target === 'string' ? target : target ? dayKey(target) : ''
  if (!next) return
  event.preventDefault()
  focusDate.value = next
  setMonth(next.slice(0, 7))
  await nextTick()
  root.value?.querySelector<HTMLElement>(`button[data-part="date"][data-date="${next}"]`)?.focus()
}
</script>

<template>
  <div ref="root" class="i-calendar w-full text-ink">
    <header data-part="header" class="mb-3 flex flex-wrap items-center gap-2">
      <h2 data-part="title" class="me-auto text-base font-semibold text-ink" aria-live="polite">{{ title }}</h2>
      <slot name="header-extra" />
      <div data-part="nav" class="flex items-center gap-1">
        <button
          type="button"
          class="inline-flex size-11 items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          :aria-label="text('previous', 'Previous month')"
          @click="go(-1)"
        >
          <svg class="size-5 rtl:-scale-x-100" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M11.78 5.22a.75.75 0 010 1.06L8.06 10l3.72 3.72a.75.75 0 11-1.06 1.06l-4.25-4.25a.75.75 0 010-1.06l4.25-4.25a.75.75 0 011.06 0z" clip-rule="evenodd" /></svg>
        </button>
        <button
          type="button"
          class="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          @click="goToday"
        >
          {{ text('today', 'Today') }}
        </button>
        <button
          type="button"
          class="inline-flex size-11 items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          :aria-label="text('next', 'Next month')"
          @click="go(1)"
        >
          <svg class="size-5 rtl:-scale-x-100" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M8.22 5.22a.75.75 0 011.06 0l4.25 4.25a.75.75 0 010 1.06l-4.25 4.25a.75.75 0 01-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 010-1.06z" clip-rule="evenodd" /></svg>
        </button>
      </div>
    </header>

    <table data-part="grid" class="w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-lg bg-surface inset-ring inset-ring-border" :role="selectable ? 'grid' : undefined">
      <caption class="sr-only">{{ title }}</caption>
      <thead>
        <tr>
          <th v-for="day in weekdays" :key="day.date" scope="col" data-part="weekday" class="border-b border-border bg-surface-sunken py-2 text-center text-xs font-semibold text-ink-muted">
            <abbr :title="day.long" class="no-underline">{{ day.short }}</abbr>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(week, index) in rows" :key="index">
          <td
            v-for="date in week"
            :key="date"
            data-part="day"
            :data-date="date"
            :data-outside="inMonth(date) ? undefined : 'true'"
            class="relative min-w-0 border-b border-e border-border p-0 align-top last:border-e-0 data-[outside=true]:bg-surface-sunken"
          >
            <div class="flex h-12 flex-col items-center gap-0.5 p-1 md:h-auto md:min-h-36 md:items-stretch md:gap-1 md:p-2">
              <button
                v-if="selectable"
                type="button"
                data-part="date"
                :data-date="date"
                :data-today="date === todayDate ? 'true' : undefined"
                :tabindex="date === tabStop ? 0 : -1"
                :aria-label="dayLabel(date)"
                :aria-pressed="chosen === date ? 'true' : 'false'"
                :aria-current="date === todayDate ? 'date' : undefined"
                class="inline-flex size-7 shrink-0 items-center justify-center self-center rounded-full text-sm text-ink after:absolute after:inset-0 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-pressed:inset-ring-2 aria-pressed:inset-ring-primary-mark aria-pressed:font-semibold aria-pressed:data-[today=true]:ring-2 aria-pressed:data-[today=true]:ring-primary-mark aria-pressed:data-[today=true]:ring-offset-2 aria-pressed:data-[today=true]:ring-offset-surface data-[today=true]:bg-primary data-[today=true]:font-semibold data-[today=true]:text-on-primary md:self-start"
                :class="inMonth(date) ? '' : 'text-ink-muted'"
                @click="pick(date)"
                @keydown="onKeydown($event, date)"
              >
                {{ dayNumber(date) }}
              </button>
              <span
                v-else
                data-part="date"
                :aria-current="date === todayDate ? 'date' : undefined"
                class="inline-flex size-7 shrink-0 items-center justify-center self-center rounded-full text-sm text-ink md:self-start"
                :class="[inMonth(date) ? '' : 'text-ink-muted', date === todayDate ? 'bg-primary font-semibold text-on-primary' : '']"
              >
                <time :datetime="date">{{ dayNumber(date) }}</time>
              </span>

              <slot name="day" :date="date" :events="byDay[date] ?? []" :in-month="inMonth(date)" :is-today="date === todayDate">
                <div v-if="byDay[date]" class="flex gap-0.5 md:hidden" aria-hidden="true" data-part="dots">
                  <span v-for="(event, i) in (byDay[date] ?? []).slice(0, 3)" :key="i" class="size-1.5 rounded-full" :class="validHex(event.color) ? '' : 'bg-primary-mark'" :style="dotStyle(event)" />
                </div>
                <ul v-if="byDay[date]" class="relative z-10 m-0 hidden min-w-0 list-none gap-0.5 p-0 md:grid" data-part="events">
                  <li v-for="(event, i) in items(date)" :key="i" class="min-w-0">
                    <button
                      v-if="event === null"
                      type="button"
                      data-part="more"
                      class="relative block cursor-pointer rounded px-1 text-start text-xs text-ink-muted after:absolute after:inset-x-0 after:top-0 after:bottom-0 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus aria-[expanded=false]:after:-bottom-2"
                      :aria-expanded="opened.has(date) ? 'true' : 'false'"
                      @click="toggleDay(date)"
                    >{{ text('more', '+{count} more', { count: hidden(date) }) }}</button>
                    <component
                      :is="hrefOf(event) ? 'a' : listening ? 'button' : 'span'"
                      v-else
                      data-part="event"
                      :href="hrefOf(event)"
                      :type="!hrefOf(event) && listening ? 'button' : undefined"
                      class="flex min-h-6 w-full min-w-0 items-center gap-1 rounded px-1 text-start text-xs text-ink"
                      :class="hrefOf(event) || listening ? 'hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus' : ''"
                      @click="(hrefOf(event) || listening) && emit('event-click', event)"
                    >
                      <span data-part="dot" class="size-2 shrink-0 rounded-full" :class="validHex(event.color) ? '' : 'bg-primary-mark'" :style="dotStyle(event)" aria-hidden="true" />
                      <span data-part="event-title" class="min-w-0 flex-1 truncate text-ink" :title="event.title">{{ event.title }}</span>
                      <time v-if="eventTime(event)" class="min-w-0 shrink-[4] truncate text-ink-muted">{{ eventTime(event) }}</time>
                    </component>
                  </li>
                </ul>
              </slot>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <section data-part="agenda" class="mt-4 md:hidden" :aria-labelledby="`${uid}-agenda`">
      <h3 :id="`${uid}-agenda`" class="mb-2 text-sm font-semibold text-ink">{{ text('agenda', 'Events this month') }}</h3>
      <ol v-if="agenda.length" class="m-0 list-none divide-y divide-border p-0">
        <li v-for="date in agenda" :key="date" class="flex gap-3 py-2">
          <time :datetime="date" class="w-16 shrink-0 text-sm font-medium text-ink">{{ agendaLabel(date) }}</time>
          <ul class="m-0 grid min-w-0 flex-1 list-none gap-1 p-0">
            <li v-for="(event, i) in byDay[date]" :key="i" class="min-w-0">
              <component
                :is="hrefOf(event) ? 'a' : listening ? 'button' : 'span'"
                data-part="event"
                :href="hrefOf(event)"
                :type="!hrefOf(event) && listening ? 'button' : undefined"
                class="flex min-h-6 w-full min-w-0 items-center gap-2 rounded text-start text-sm text-ink"
                :class="hrefOf(event) || listening ? 'hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus' : ''"
                @click="(hrefOf(event) || listening) && emit('event-click', event)"
              >
                <span data-part="dot" class="size-2 shrink-0 rounded-full" :class="validHex(event.color) ? '' : 'bg-primary-mark'" :style="dotStyle(event)" aria-hidden="true" />
                <time v-if="eventTime(event)" class="min-w-0 shrink-[4] truncate text-ink-muted">{{ eventTime(event) }}</time>
                <span data-part="event-title" class="min-w-0 text-ink">{{ event.title }}</span>
              </component>
            </li>
          </ul>
        </li>
      </ol>
      <p v-else class="m-0 text-sm text-ink-muted">{{ text('empty', 'No events this month') }}</p>
    </section>
  </div>
</template>
