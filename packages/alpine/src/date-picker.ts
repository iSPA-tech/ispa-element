import { addDays, addMonths, addYears, compareDay, dayKey, formatDate, isSameDay, monthGrid, monthNames, moveDay, quarterOf, startOfDay, weekdayNames, weekStartOf, type Picker } from '@ispa-tech/element-core'
import { clsOf, createShell, focusWhenShown, make, pageLocale, readFormatted, timeColumns, toggleClasses, type Shell, type TimeColumns } from './picker-shell.ts'
import type { Magics } from './types.ts'

type TimeConfig = { format: string; use12Hours: boolean; hourStep: number; minuteStep: number; secondStep: number }
type Preset = { label?: string; value: string | Array<string | null> }
type Mode = 'date' | 'month' | 'year'
type Pair = [Date | null, Date | null]
type Value = string | null | Array<string | null>

export type DatePickerOptions = {
  /** Two fields (start and end) instead of one. */
  range?: boolean
  picker?: Picker
  /** What the field shows (dayjs tokens). */
  format?: string
  /** What is posted: the format of `value`. */
  valueFormat?: string
  value?: Value
  /** Hour, minute and second columns next to the calendar; the value is committed with OK. */
  time?: Partial<TimeConfig> | null
  allowClear?: boolean
  disabled?: boolean | boolean[]
  /** ISO dates (`2026-12-25`) and `[from, to]` ranges of them that cannot be chosen. */
  disabledDates?: Array<string | [string, string]>
  /** ISO dates: nothing before `min` or after `max` can be chosen. */
  min?: string | null
  max?: string | null
  presets?: Preset[]
}

type Self = Magics & { model: Value }

const DEFAULT_FORMAT: Record<string, string> = { date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY' }
const withTime = (day: Date, from: Date | null) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), from?.getHours() ?? 0, from?.getMinutes() ?? 0, from?.getSeconds() ?? 0)
const keyToDate = (key: string) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10)))

/**
 * `x-data="ispaDatePicker({ range, picker, format, valueFormat, value, time, disabledDates, min, max, presets, ... })"` on
 * the root of the date picker and, with `range: true`, the range picker. Mirrors `i-date-picker` and `i-range-picker`.
 * The markup is in its final state: a text input per field that holds the value in `format` and posts under `name`
 * without JavaScript. Alpine moves the name to a hidden input that posts the value in `valueFormat` (`name[0]` and
 * `name[1]` for a range), opens the panel under the field and builds the days (or the months, quarters and years) in it.
 * Month and weekday names come from `Intl` with the page language.
 *
 * Parts, by `data-part`: `input` (or `start` and `end`), `clear`, `icon`, `panel` (with the `data-cls-*` classes and the
 * `data-label-previous-year|previous-decade|next-year|next-decade` texts), `calendar` with `prev-year`, `prev-month`,
 * `month`, `year`, `decade`, `next-month`, `next-year` and `grid`, `time` (the columns go here), `presets` with
 * `preset` buttons (`data-preset` is the index in `presets`), `today`, `ok`. A `change` event carries the value (a string,
 * or the pair); bind it with `x-modelable="model"`.
 *
 * A day cell is `[role="gridcell"][data-date]`; it has `aria-selected`, `aria-disabled` when it cannot be chosen,
 * `data-in-range` and `data-range-edge`. Typing: Enter and leaving the field read the text; text that does not fit, or a
 * day that cannot be chosen, goes back.
 */
export function ispaDatePicker(options: DatePickerOptions = {}) {
  const range = options.range === true
  const picker: Picker = options.picker ?? 'date'
  const time: TimeConfig | null = picker === 'date' && options.time ? { format: 'HH:mm:ss', use12Hours: false, hourStep: 1, minuteStep: 1, secondStep: 1, ...options.time } : null
  const format = options.format || (time ? `YYYY-MM-DD ${time.format}` : (DEFAULT_FORMAT[picker] ?? DEFAULT_FORMAT.date!))
  const valueFormat = options.valueFormat || (time ? `YYYY-MM-DD ${time.format}` : 'YYYY-MM-DD')
  const allowClear = options.allowClear !== false
  const count = range ? 2 : 1
  const disabled = [0, 1].map((i) => (Array.isArray(options.disabled) ? options.disabled[i] === true : options.disabled === true))
  const presets = options.presets ?? []
  const list = options.disabledDates ?? []

  let self: Self
  let root: HTMLElement
  let shell: Shell
  let grid: HTMLElement
  let columns: TimeColumns | null = null
  let cls: (name: string) => string[] = () => []
  let locale = 'en-US'
  let weekStart = 1
  let committed: Pair = [null, null]
  let pending: Pair = [null, null]
  // One end typed while the other is still missing: it stays in its field, with no value yet, until the other end is known.
  let typed: Pair | null = null
  let draft: Date | null = null
  let viewDate = startOfDay(new Date())
  let mode: Mode = picker === 'year' ? 'year' : picker === 'month' || picker === 'quarter' ? 'month' : 'date'
  let active = 0
  let hover: Date | null = null
  let builtKey = ''
  let cells: Array<{ el: HTMLElement; date: Date }> = []
  let stopListening: Array<() => void> = []
  let started = false

  // ---- values ----------------------------------------------------------------------------------------------------

  const show = (d: Date | null) => (d ? formatDate(d, format, locale) : '')
  const readValue = (v: unknown): Date | null => readFormatted(v, valueFormat) ?? readFormatted(v, format)
  const toPair = (model: unknown): Pair => {
    const items = Array.isArray(model) ? model : [model]
    return [readValue(items[0]), count === 2 ? readValue(items[1]) : null]
  }
  const written = (pair: Pair): string[] => pair.slice(0, count).map((d) => (d ? formatDate(d, valueFormat, locale) : ''))
  const modelOf = (pair: Pair): Value => (pair.slice(0, count).some(Boolean) ? (range ? written(pair) : written(pair)[0]!) : null)
  const sameModel = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

  const blocked = (d: Date): boolean => {
    const key = dayKey(d)
    if ((options.min && key < options.min) || (options.max && key > options.max)) return true
    return list.some((item) => (Array.isArray(item) ? key >= item[0] && key <= item[1] : key === item))
  }
  const isOpen = () => shell.isOpen()
  const shown = (): Pair => (isOpen() ? pending : (typed ?? committed))
  const selected = (): Date | null => (range ? null : time ? draft : committed[0])

  // ---- the fields ------------------------------------------------------------------------------------------------

  function paintFields() {
    const pair = shown()
    shell.inputs.forEach((input, i) => {
      // The first paint keeps the text the server wrote when it holds no date (text that is no date, shown as typed).
      if (started || pair[i]) input.value = show(pair[i] ?? null)
    })
    shell.writeValues(written(committed))
    shell.setClearable(allowClear && committed.slice(0, count).some(Boolean))
    const on = cls('active-input')
    shell.inputs.forEach((input, i) => toggleClasses(input, on, isOpen() && range && i === active))
  }

  function commit(pair: Pair | null) {
    if (!pair) committed = [null, null]
    else {
      const [a, b] = pair
      committed = a && b && (compareDay(a, b) > 0 || (compareDay(a, b) === 0 && a > b)) ? [b, a] : pair
    }
    pending = [...committed]
    draft = committed[0]
    typed = null
    const model = modelOf(committed)
    self.model = model
    paintFields()
    root.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: model }))
  }

  // ---- the panel -------------------------------------------------------------------------------------------------

  const part = <T extends HTMLElement>(name: string) => shell.panel.querySelector<T>(`[data-part="${name}"]`)
  const label = (name: string, fallback: string) => shell.panel.dataset['label' + name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase())] ?? fallback

  function bounds(): [Date, Date] | null {
    if (!range) return null
    const start = pending[0]
    const end = pending[1] ?? (pending[0] ? hover : null)
    if (!start || !end) return null
    return compareDay(start, end) <= 0 ? [start, end] : [end, start]
  }

  /** Rebuild the grid when the view moved to another month, decade or mode; otherwise only the states change. */
  function render() {
    const year = viewDate.getFullYear()
    const month = viewDate.getMonth()
    const first = Math.floor(year / 10) * 10
    const key = `${mode}:${mode === 'year' ? first : mode === 'month' ? year : `${year}-${month}`}`
    const monthButton = part('month')
    const yearButton = part('year')
    const decade = part('decade')
    const dateMode = mode === 'date'
    if (monthButton) {
      monthButton.hidden = !dateMode
      monthButton.textContent = monthNames(locale)[month]!
    }
    if (yearButton) {
      yearButton.hidden = mode === 'year'
      yearButton.textContent = String(year)
    }
    if (decade) {
      decade.hidden = mode !== 'year'
      decade.textContent = `${first} - ${first + 9}`
    }
    for (const name of ['prev-month', 'next-month']) {
      const el = part(name)
      if (el) el.hidden = !dateMode
    }
    const yearLabels: Array<[string, string, string]> = [['prev-year', 'previous', 'Previous'], ['next-year', 'next', 'Next']]
    for (const [name, prefix, word] of yearLabels) part(name)?.setAttribute('aria-label', mode === 'year' ? label(`${prefix}-decade`, `${word} decade`) : label(`${prefix}-year`, `${word} year`))
    if (key !== builtKey) build()
    paintCells()
  }

  function build() {
    builtKey = `${mode}:${mode === 'year' ? Math.floor(viewDate.getFullYear() / 10) * 10 : mode === 'month' ? viewDate.getFullYear() : `${viewDate.getFullYear()}-${viewDate.getMonth()}`}`
    grid.replaceChildren()
    cells = []
    const year = viewDate.getFullYear()
    const month = viewDate.getMonth()
    if (mode === 'date') {
      grid.className = cls('grid-days').join(' ')
      const head = make('div', cls('row'), { role: 'row' })
      const short = weekdayNames(locale, weekStart)
      const narrow = weekdayNames(locale, weekStart, 'narrow')
      const long = weekdayNames(locale, weekStart, 'long')
      short.forEach((name, i) => {
        const column = make('span', cls('weekday'), { role: 'columnheader', 'aria-label': long[i] })
        // Large text in a narrow panel shows the one-letter name: the short names would run into each other.
        column.append(make('span', cls('weekday-short'), { 'data-part': 'weekday' }, name), make('span', cls('weekday-narrow'), { 'aria-hidden': 'true' }, narrow[i]))
        head.append(column)
      })
      grid.append(head)
      const full = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })
      const days = monthGrid(year, month + 1, weekStart)
      for (let r = 0; r < 6; r++) {
        const row = make('div', cls('row'), { role: 'row' })
        for (const d of days.slice(r * 7, r * 7 + 7)) {
          const el = make('div', cls('cell'), { role: 'gridcell', 'data-date': dayKey(d), 'aria-label': full.format(d) }, String(d.getDate()))
          row.append(el)
          cells.push({ el, date: d })
        }
        grid.append(row)
      }
      return
    }
    const quarter = picker === 'quarter' && mode === 'month'
    grid.className = (quarter ? cls('grid-quarters') : cls('grid-months')).join(' ')
    let items: Array<{ text: string; attrs: Record<string, string>; date: Date; outside: boolean }>
    if (mode === 'year') {
      const first = Math.floor(year / 10) * 10 - 1
      items = Array.from({ length: 12 }, (_, i) => ({ text: String(first + i), attrs: { 'data-year': String(first + i) }, date: new Date(first + i, month, 1), outside: i === 0 || i === 11 }))
    } else if (quarter) {
      items = [0, 1, 2, 3].map((q) => ({ text: `Q${q + 1}`, attrs: { 'data-quarter': `${year}-Q${q + 1}` }, date: new Date(year, q * 3, 1), outside: false }))
    } else {
      const names = monthNames(locale, 'short')
      items = names.map((text, i) => ({ text, attrs: { 'data-month': `${year}-${String(i + 1).padStart(2, '0')}` }, date: new Date(year, i, 1), outside: false }))
    }
    for (const item of items) {
      const el = make('div', [...cls('cell'), ...cls('cell-block')], { role: 'gridcell', ...item.attrs }, item.text)
      if (item.outside) el.dataset.outside = 'true'
      grid.append(el)
      cells.push({ el, date: item.date })
    }
  }

  const unitFocused = (d: Date) => (mode === 'year' ? d.getFullYear() === viewDate.getFullYear() : picker === 'quarter' ? quarterOf(d) === quarterOf(viewDate) : d.getMonth() === viewDate.getMonth())
  const unitSelected = (d: Date, s: Date | null) => !!s && (mode === 'year' ? s.getFullYear() === d.getFullYear() : s.getFullYear() === d.getFullYear() && (picker === 'quarter' ? quarterOf(s) === quarterOf(d) : s.getMonth() === d.getMonth()))
  const unitBlocked = (d: Date) => ((mode === 'year' && picker === 'year') || (mode === 'month' && (picker === 'month' || picker === 'quarter'))) && blocked(d)

  function paintCells() {
    const s = selected()
    const span = bounds()
    const today = new Date()
    for (const { el, date } of cells) {
      let isSelected: boolean
      let isBlocked: boolean
      let focused: boolean
      let outside: boolean
      let inRange = false
      let edge = false
      if (mode === 'date') {
        outside = date.getMonth() !== viewDate.getMonth()
        inRange = !!span && compareDay(date, span[0]) >= 0 && compareDay(date, span[1]) <= 0
        edge = !!span && (isSameDay(date, span[0]) || isSameDay(date, span[1]))
        isSelected = (!!s && isSameDay(date, s)) || edge
        isBlocked = blocked(date)
        focused = isSameDay(date, viewDate)
        toggleClasses(el, cls('today'), isSameDay(date, today))
        if (isSameDay(date, today)) el.setAttribute('aria-current', 'date')
        else el.removeAttribute('aria-current')
      } else {
        outside = el.dataset.outside === 'true'
        isSelected = unitSelected(date, s)
        isBlocked = unitBlocked(date)
        focused = unitFocused(date)
      }
      toggleClasses(el, cls('outside'), outside)
      toggleClasses(el, cls('range'), inRange)
      toggleClasses(el, cls('selected'), isSelected)
      toggleClasses(el, cls('blocked'), isBlocked)
      el.tabIndex = focused ? 0 : -1
      el.setAttribute('aria-selected', isSelected ? 'true' : 'false')
      if (isBlocked) el.setAttribute('aria-disabled', 'true')
      else el.removeAttribute('aria-disabled')
      if (inRange) el.dataset.inRange = 'true'
      else delete el.dataset.inRange
      if (edge) el.dataset.rangeEdge = 'true'
      else delete el.dataset.rangeEdge
    }
  }

  function focusCell() {
    focusWhenShown(() => grid.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]'))
  }
  const go = (next: Date) => {
    viewDate = next
    render()
  }

  // ---- choosing --------------------------------------------------------------------------------------------------

  function pick(date: Date) {
    if (picker === 'week') date = addDays(date, -((date.getDay() - weekStart + 7) % 7))
    viewDate = date
    if (range) {
      const k = active
      const day = time ? withTime(date, pending[k] ?? committed[k] ?? null) : date
      // A new start asks for a new end, unless the end was chosen first.
      pending = k === 0 ? [day, pending[0] ? null : pending[1]] : [pending[0], day]
      typed = null
      if (pending[0] && pending[1]) {
        if (!time) {
          commit(pending)
          shell.close(true)
          return
        }
      } else active = k === 0 ? 1 : 0
      paintFields()
      columns?.update(pending[active] ?? null)
      render()
      return
    }
    if (time) {
      draft = withTime(date, draft ?? committed[0])
      columns?.update(draft)
      render()
      return
    }
    commit([picker === 'date' ? withTime(date, committed[0]) : date, null])
    shell.close(true)
  }

  function activate(date: Date) {
    if (mode === 'year') {
      if (picker === 'year') return pick(new Date(date.getFullYear(), 0, 1))
      const month = viewDate.getMonth()
      go(new Date(date.getFullYear(), month, Math.min(viewDate.getDate(), new Date(date.getFullYear(), month + 1, 0).getDate())))
      mode = 'month'
    } else if (picker === 'month' || picker === 'quarter') return pick(date)
    else {
      go(addMonths(new Date(viewDate.getFullYear(), viewDate.getMonth(), viewDate.getDate()), date.getMonth() - viewDate.getMonth()))
      mode = 'date'
    }
    render()
    focusCell()
  }

  function confirm() {
    if (range) {
      if (!(pending[0] && pending[1])) return
      commit(pending)
      root.dispatchEvent(new CustomEvent('ok', { bubbles: true, detail: modelOf(committed) }))
    } else {
      const date = draft ?? committed[0]
      if (!date) return
      commit([date, null])
      root.dispatchEvent(new CustomEvent('ok', { bubbles: true, detail: modelOf(committed) }))
    }
    shell.close(true)
  }

  function usePreset(index: number) {
    const value = presets[index]?.value
    const pair = toPair(value)
    if (!pair[0] || (range && !pair[1])) return
    commit(pair)
    shell.close(true)
  }

  function now() {
    const date = new Date()
    if (blocked(date)) return
    if (time) {
      draft = date
      columns?.update(draft)
      viewDate = startOfDay(date)
      render()
    } else pick(date)
  }

  // ---- typing ----------------------------------------------------------------------------------------------------

  function readText(i: number) {
    const raw = shell.inputs[i]!.value.trim()
    const others = shell.inputs.some((input, j) => j !== i && input.value.trim() !== '')
    if (raw === '') {
      // Emptying every field clears the value (the keyboard and touch way to clear); emptying one goes back.
      if (allowClear && !others) {
        commit(null)
        return
      }
    } else {
      const date = readFormatted(raw, format)
      if (date && !blocked(date) && !(count === 1 && committed[0] && date.getTime() === committed[0].getTime())) {
        const next: Pair = [...shown()]
        next[i] = date
        // Out of order with the old value of the other end: a new range is being typed. Swapping now would put the old date where nobody typed it.
        const halfway = !!next[0] && !!next[1] && next[0] > next[1] && next[1 - i]!.getTime() === committed[1 - i]?.getTime()
        if (count === 1 || (next[0] && next[1] && !halfway)) {
          commit(next)
        } else typed = pending = next
      }
    }
    paintFields()
  }
  const changedText = (i: number) => shell.inputs[i]!.value.trim() !== show(shown()[i] ?? null)
  const readChanged = () => shell.inputs.forEach((_, i) => changedText(i) && readText(i))
  /** The focus leaves the control: a pair that waited for its other end is the value now. */
  const commitTyped = () => {
    if (typed?.[0] && typed[1]) commit(typed)
  }
  const isField = (target: EventTarget | null) => shell.inputs.includes(target as HTMLInputElement)

  function listen(target: EventTarget, type: string, handler: (event: any) => void) {
    target.addEventListener(type, handler)
    stopListening.push(() => target.removeEventListener(type, handler))
  }

  function onOpen(open: boolean) {
    if (open) {
      pending = [...(typed ?? committed)]
      draft = committed[0]
      hover = null
      viewDate = new Date(pending[active] ?? startOfDay(new Date()))
      mode = picker === 'year' ? 'year' : picker === 'month' || picker === 'quarter' ? 'month' : 'date'
      builtKey = ''
      columns?.update(time ? ((range ? pending[active] : draft) ?? null) : null)
      render()
    }
    paintFields()
    root.dispatchEvent(new CustomEvent('open-change', { bubbles: true, detail: open }))
  }

  return {
    model: (options.value ?? null) as Value,
    init(this: Self) {
      self = this
      root = this.$el
      locale = pageLocale()
      weekStart = weekStartOf(locale)
      committed = toPair(this.model)
      const created = createShell(root, {
        disabled,
        onLeave(refocus) {
          readChanged()
          // A press outside while the focus is in the panel: no field will blur.
          if (!refocus && !isField(document.activeElement)) commitTyped()
        },
        onEscape: () => (typed = null),
        onToggle: onOpen,
        onClear() {
          commit(null)
          shell.close(true)
        },
      })
      const gridEl = created?.panel.querySelector<HTMLElement>('[data-part="grid"]')
      if (!created || !gridEl) return
      shell = created
      grid = gridEl
      cls = clsOf(shell.panel)

      const host = part('time')
      if (host && time) columns = timeColumns(host, shell.panel, time, (date) => {
        if (range) {
          pending = pending.slice() as Pair
          pending[active] = date
          paintFields()
        } else draft = date
        columns?.update(date)
      })

      shell.inputs.forEach((input, i) => {
        if (disabled[i]) input.disabled = true
        listen(input, 'click', () => {
          if (disabled[i]) return
          active = i
          if (isOpen()) {
            viewDate = new Date(pending[i] ?? committed[i] ?? viewDate)
            columns?.update(pending[i] ?? null)
            paintFields()
            render()
          } else shell.open(i)
        })
        listen(input, 'keydown', (event: KeyboardEvent) => {
          if (disabled[i] || event.isComposing) return
          if (event.key === 'ArrowDown' && !event.altKey) {
            event.preventDefault()
            active = i
            shell.open(i)
            render()
            focusCell()
          } else if (event.key === 'Enter') {
            event.preventDefault()
            if (changedText(i)) readText(i)
            else if (isOpen()) shell.close(false)
            else {
              active = i
              shell.open(i)
            }
          }
        })
        listen(input, 'blur', (event: FocusEvent) => {
          if (shell.panel.contains(event.relatedTarget as Node | null)) return
          if (changedText(i)) readText(i)
          if (!isField(event.relatedTarget)) commitTyped()
        })
      })

      // The days and the cells of the other grids: one listener each on the grid.
      const cellOf = (event: Event) => (event.target as HTMLElement).closest<HTMLElement>('[role="gridcell"]')
      const dateOf = (el: HTMLElement | null) => cells.find((c) => c.el === el)?.date ?? null
      listen(grid, 'click', (event: Event) => {
        const date = dateOf(cellOf(event))
        if (!date) return
        if (mode === 'date') {
          if (!blocked(date)) pick(date)
        } else if (!unitBlocked(date)) activate(date)
      })
      listen(grid, 'mouseover', (event: Event) => {
        const date = mode === 'date' ? dateOf(cellOf(event)) : null
        if (date && range) {
          hover = date
          paintCells()
        }
      })
      listen(grid, 'mouseleave', () => {
        if (hover) {
          hover = null
          paintCells()
        }
      })
      listen(grid, 'focusin', (event: Event) => {
        const date = mode === 'date' ? dateOf(cellOf(event)) : null
        if (date && range && !isSameDay(date, hover ?? new Date(0))) {
          hover = date
          paintCells()
        }
      })
      listen(grid, 'keydown', (event: KeyboardEvent) => {
        if (mode === 'date') {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            if (!blocked(viewDate)) pick(viewDate)
            return
          }
          const next = moveDay(event, viewDate, weekStart)
          if (!next) return
          event.preventDefault()
          hover = next
          go(next)
          focusCell()
          return
        }
        const years = mode === 'year'
        const quarter = picker === 'quarter'
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          const focused = cells.find((c) => unitFocused(c.date))
          if (focused && !unitBlocked(focused.date)) activate(focused.date)
          return
        }
        // One step is a year in the year grid, a quarter in the quarter grid and a month in the month grid; a row is three.
        const by = (n: number) => (years ? addYears(viewDate, n) : addMonths(viewDate, n * (quarter ? 3 : 1)))
        const row = quarter ? 1 : 3
        const moves: Record<string, Date> = {
          ArrowLeft: by(-1), ArrowRight: by(1), ArrowUp: by(-row), ArrowDown: by(row),
          PageUp: addYears(viewDate, years ? -10 : -1), PageDown: addYears(viewDate, years ? 10 : 1),
        }
        const next = moves[event.key]
        if (!next) return
        event.preventDefault()
        go(next)
        focusCell()
      })

      // The header.
      const step = (name: string, move: () => Date) => {
        const el = part(name)
        if (el) listen(el, 'click', () => go(move()))
      }
      step('prev-year', () => addYears(viewDate, mode === 'year' ? -10 : -1))
      step('next-year', () => addYears(viewDate, mode === 'year' ? 10 : 1))
      step('prev-month', () => addMonths(viewDate, -1))
      step('next-month', () => addMonths(viewDate, 1))
      // The month and the year button open their grid. The button itself goes away, so a focus on it moves into the grid.
      for (const name of ['month', 'year'] as const) {
        const button = part(name)
        if (button) listen(button, 'click', () => {
          const focused = shell.panel.contains(document.activeElement)
          mode = name
          render()
          if (focused) focusCell()
        })
      }

      for (const button of Array.from(shell.panel.querySelectorAll<HTMLElement>('[data-part="preset"]'))) listen(button, 'click', () => usePreset(Number(button.dataset.preset)))
      const today = part('today')
      if (today) listen(today, 'click', now)
      const ok = part('ok')
      if (ok) listen(ok, 'click', confirm)

      paintFields()
      started = true
      // A value set from outside (`x-model`) shows the same way as one chosen here.
      this.$watch('model', (value) => {
        if (sameModel(value, modelOf(committed))) return
        committed = toPair(value)
        pending = [...committed]
        typed = null
        draft = committed[0]
        paintFields()
        if (isOpen()) render()
      })
    },
    destroy() {
      for (const stop of stopListening) stop()
      stopListening = []
      columns?.destroy()
      shell?.destroy()
    },
  }
}
