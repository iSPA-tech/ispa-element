import {
  addMonths, addYears, bemClasses, compareDay, dayKey, focusSoon, isSameDay, monthGrid, monthNames, moveDay, pickerCalendarRecipe, pickerCellRecipe, quarterOf, weekdayNames,
  type Picker,
} from '@ispa-tech/element-core'
import { draw, escapeText, idOf } from '../base.ts'

export type Pair = [Date | null, Date | null]
type Mode = 'date' | 'month' | 'year'

export interface CalendarOptions {
  picker: Picker
  locale: string
  /** 0 Sunday to 6 Saturday. */
  weekStart: number
  text: (key: string, fallback: string) => string
  /** A date that cannot be chosen. */
  blocked: (date: Date) => boolean
  selected: () => Date | null
  /** The two ends of a range. With only a start, the range runs up to the day under the pointer. */
  range?: () => Pair
  pick: (date: Date) => void
}

const startMode = (picker: Picker): Mode => (picker === 'year' || picker === 'month' ? picker : picker === 'quarter' ? 'month' : 'date')
const set = (el: Element, name: string, value: string | false) => (value === false ? el.removeAttribute(name) : el.setAttribute(name, value))

/**
 * The calendar of a picker: a grid of days (WAI-ARIA grid pattern, one tab stop that roves with the arrow keys), and grids of months, quarters
 * and years. It owns no value. The cells stay in the page while their content changes, so the focus and a press on them are not lost.
 */
export function createCalendar({ picker, locale, weekStart, text, blocked, selected, range, pick }: CalendarOptions) {
  const t = (key: string, fallback: string) => escapeText(text(`ispa.datepicker.${key}`, fallback))
  const quarter = picker === 'quarter'
  const { parts } = bemClasses(pickerCalendarRecipe, { columns: quarter ? 'four' : 'three' })
  const button = (part: string, look: string, path: string) =>
    `<button type="button" class="${look}" data-part="${part}"><svg class="${parts.chevron}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg></button>`
  const label = (part: string, name: string) => `<button type="button" class="${parts.label}" data-part="${part}" aria-label="${name}"></button>`
  const el = draw(
    `<div class="${bemClasses(pickerCalendarRecipe).root}"><div class="${parts.header}">` +
      `<span class="${parts.side}">${button('prev-year', parts.jump!, 'M10 5l-5 5 5 5M15 5l-5 5 5 5')}${button('prev-month', parts.step!, 'M12 5l-5 5 5 5')}</span>` +
      `<span class="${parts.title}" aria-live="polite">${label('month', t('choose_month', 'Choose a month'))}${label('year', t('choose_year', 'Choose a year'))}<span class="${parts.decade}"></span></span>` +
      `<span class="${parts.side}">${button('next-month', parts.step!, 'M8 5l5 5-5 5')}${button('next-year', parts.jump!, 'M5 5l5 5-5 5M10 5l5 5-5 5')}</span></div></div>`,
  )
  const part = (name: string) => el.querySelector<HTMLElement>(`[data-part="${name}"]`)!
  const title = el.querySelector<HTMLElement>('[aria-live]')!
  const today = new Date()
  const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })
  part('prev-month').setAttribute('aria-label', text('ispa.datepicker.previous_month', 'Previous month'))
  part('next-month').setAttribute('aria-label', text('ispa.datepicker.next_month', 'Next month'))

  let mode = startMode(picker)
  let view = today
  let hover: Date | null = null
  let grid: HTMLElement | null = null
  let cells: HTMLElement[] = []
  let dates: Date[] = []

  /** The grid of the mode, still empty. */
  function build(): void {
    grid?.remove()
    hover = null
    let next: HTMLElement
    if (mode === 'date') {
      const [short, narrow, long] = [weekdayNames(locale, weekStart), weekdayNames(locale, weekStart, 'narrow'), weekdayNames(locale, weekStart, 'long')]
      // Large text in a narrow panel shows the one-letter name: the short names would run into each other.
      const heads = short.map((name, i) => `<span role="columnheader" aria-label="${long[i]}" class="${parts.weekday}"><span class="${parts['weekday-short']}">${name}</span><span class="${parts['weekday-narrow']}" aria-hidden="true">${narrow[i]}</span></span>`)
      const week = `<div role="row" class="${parts.week}">${'<div role="gridcell"></div>'.repeat(7)}</div>`
      next = draw(`<div role="grid" class="${parts.days}"><div role="row" class="${parts.weekdays}">${heads.join('')}</div>${week.repeat(6)}</div>`)
    } else next = draw(`<div role="grid" class="${parts.cells}">${'<div role="gridcell"></div>'.repeat(quarter && mode === 'month' ? 4 : 12)}</div>`)
    next.setAttribute('aria-labelledby', idOf(title))
    cells = [...next.querySelectorAll<HTMLElement>('[role="gridcell"]')]
    el.append(next)
    grid = next
  }

  function paint(): void {
    const [year, month] = [view.getFullYear(), view.getMonth()]
    const years = mode === 'year'
    const firstYear = Math.floor(year / 10) * 10 - 1
    for (const name of ['prev-month', 'next-month', 'month']) part(name).hidden = mode !== 'date'
    part('month').textContent = monthNames(locale)[month]!
    part('year').textContent = String(year)
    part('year').hidden = years
    const decade = title.lastElementChild as HTMLElement
    decade.hidden = !years
    decade.textContent = `${firstYear + 1} - ${firstYear + 10}`
    part('prev-year').setAttribute('aria-label', years ? text('ispa.datepicker.previous_decade', 'Previous decade') : text('ispa.datepicker.previous_year', 'Previous year'))
    part('next-year').setAttribute('aria-label', years ? text('ispa.datepicker.next_decade', 'Next decade') : text('ispa.datepicker.next_year', 'Next year'))

    const chosen = selected()
    if (mode === 'date') {
      const [from, to] = range?.() ?? [null, null]
      const end = to ?? (from && hover)
      const bounds = from && end ? (compareDay(from, end) <= 0 ? [from, end] : [end, from]) : from ? [from, from] : null
      dates = monthGrid(year, month + 1, weekStart)
      dates.forEach((date, i) => {
        const cell = cells[i]!
        const picked = !!chosen && isSameDay(date, chosen)
        const inRange = !!end && !!bounds && compareDay(date, bounds[0]!) >= 0 && compareDay(date, bounds[1]!) <= 0
        const edge = !!end && !!bounds && (isSameDay(date, bounds[0]!) || isSameDay(date, bounds[1]!))
        const off = blocked(date)
        const now = isSameDay(date, today)
        cell.className = bemClasses(pickerCellRecipe, { idle: !picked && !edge, outside: date.getMonth() !== month, 'in-range': inRange, selected: picked || edge, today: now, disabled: off }).root
        cell.textContent = String(date.getDate())
        cell.tabIndex = isSameDay(date, view) ? 0 : -1
        cell.dataset.date = dayKey(date)
        set(cell, 'aria-label', fullDate.format(date))
        set(cell, 'aria-selected', String(picked || edge))
        set(cell, 'aria-disabled', off && 'true')
        set(cell, 'aria-current', now && 'date')
      })
      return
    }
    const names = monthNames(locale, 'short')
    dates = cells.map((_, i) => (years ? new Date(firstYear + i, month, 1) : new Date(year, quarter ? i * 3 : i, 1)))
    const same = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && (years || (quarter ? quarterOf(a) === quarterOf(b) : a.getMonth() === b.getMonth()))
    dates.forEach((date, i) => {
      const cell = cells[i]!
      const picked = !!chosen && same(date, chosen)
      const off = isOff(date)
      cell.className = bemClasses(pickerCellRecipe, { idle: !picked, wide: true, outside: years && (i === 0 || i === 11), selected: picked, disabled: off }).root
      cell.textContent = years ? String(date.getFullYear()) : quarter ? `Q${i + 1}` : names[i]!
      cell.tabIndex = same(date, view) ? 0 : -1
      set(cell, 'aria-selected', String(picked))
      set(cell, 'aria-disabled', off && 'true')
    })
  }

  // A month or a year on the way to a day can always be opened.
  const isOff = (date: Date) => (mode === startMode(picker) || mode === 'date') && blocked(date)
  const focusCell = () => focusSoon(() => cells.find((cell) => cell.tabIndex === 0))
  function show(date: Date, focus = false): void {
    view = date
    paint()
    if (focus) focusCell()
  }
  function turn(next: Mode, focus: boolean): void {
    mode = next
    build()
    show(view, focus)
  }

  function choose(date: Date): void {
    if (isOff(date)) return
    if (mode === startMode(picker)) return pick(mode === 'year' ? new Date(date.getFullYear(), 0, 1) : date)
    // On the way to a day or a month: the same day of the chosen month, or its last one.
    const years = mode === 'year'
    view = addMonths(view, years ? (date.getFullYear() - view.getFullYear()) * 12 : date.getMonth() - view.getMonth())
    turn(years ? 'month' : 'date', true)
  }
  function move(event: KeyboardEvent): Date | null {
    if (mode === 'date') return moveDay(event, view, weekStart)
    // One step is a year in the grid of years, a quarter or a month in the others; a row is three, or one quarter.
    const years = mode === 'year'
    const by = (n: number) => (years ? addYears(view, n) : addMonths(view, n * (quarter ? 3 : 1)))
    const row = quarter && !years ? 1 : 3
    const steps: Record<string, () => Date> = {
      ArrowLeft: () => by(-1), ArrowRight: () => by(1), ArrowUp: () => by(-row), ArrowDown: () => by(row),
      PageUp: () => addYears(view, years ? -10 : -1), PageDown: () => addYears(view, years ? 10 : 1),
    }
    return steps[event.key]?.() ?? null
  }

  const cellAt = (event: Event) => cells.indexOf((event.target as Element).closest<HTMLElement>('[role="gridcell"]')!)
  const onHover = (date: Date | null) => {
    if (!range || mode !== 'date' || (date && hover && isSameDay(date, hover))) return
    hover = date
    paint()
  }
  el.addEventListener('click', (event) => {
    const at = cellAt(event)
    if (at >= 0) return choose(dates[at]!)
    const name = (event.target as Element).closest<HTMLElement>('[data-part]')?.dataset.part
    const years = mode === 'year' ? 10 : 1
    if (name === 'prev-year') show(addYears(view, -years))
    else if (name === 'next-year') show(addYears(view, years))
    else if (name === 'prev-month') show(addMonths(view, -1))
    else if (name === 'next-month') show(addMonths(view, 1))
    // The button itself goes away with its grid, so a focus on it moves into the next one.
    else if (name === 'month' || name === 'year') turn(name, el.contains(document.activeElement))
  })
  el.addEventListener('keydown', (event) => {
    if (cellAt(event) < 0) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      return choose(dates[cellAt(event)]!)
    }
    const next = move(event)
    if (!next) return
    event.preventDefault()
    hover = range ? next : null
    show(next, true)
  })
  for (const type of ['mouseover', 'focusin']) el.addEventListener(type, (event) => cellAt(event) >= 0 && onHover(dates[cellAt(event)]!))
  el.addEventListener('mouseleave', () => onHover(null))
  build()
  return { el, show, paint }
}
