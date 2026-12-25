'use client'

// The calendar of the date picker: a grid of days (WAI-ARIA grid pattern, one tab stop that roves with the arrow keys),
// and grids of months, quarters and years. It owns no value: it reports what was chosen and the date it is showing.
import {
  addMonths, addYears, bemClasses, compareDay, dayKey, isSameDay, monthGrid, monthNames, moveDay, pickerCalendarRecipe, pickerCellRecipe, quarterOf, weekdayNames,
  type Picker,
} from '@ispa-tech/element-core'
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useIspaConfig } from '../config'
import { focusSoon } from './focus'

export interface CalendarPanelProps {
  picker: Picker
  /** The date the grid shows and the cell that has the focus. */
  viewDate: Date
  selected: Date | null
  rangeStart?: Date | null
  rangeEnd?: Date | null
  /** The day under the pointer or the focus: with only a start, the range runs up to it. */
  hover?: Date | null
  onHover?: (date: Date | null) => void
  disabledDate: (date: Date) => boolean
  locale: string
  weekStart: number
  /** Each new number above 0 moves the focus into the grid. */
  focusRequest: number
  onViewDate: (date: Date) => void
  onPick: (date: Date) => void
}

type Mode = 'date' | 'month' | 'year'
const startMode = (picker: Picker): Mode => (picker === 'year' ? 'year' : picker === 'month' || picker === 'quarter' ? 'month' : 'date')
const isChoice = (event: KeyboardEvent) => event.key === 'Enter' || event.key === ' '

function Chevron({ className, path }: { className?: string; path: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

export function CalendarPanel({ picker, viewDate, selected, rangeStart, rangeEnd, hover, onHover, disabledDate, locale, weekStart, focusRequest, onViewDate: go, onPick }: CalendarPanelProps) {
  const config = useIspaConfig()
  const t = (key: string, fallback: string) => config.t(`ispa.datepicker.${key}`, fallback)
  const headId = useId()
  const root = useRef<HTMLDivElement>(null)
  const [today] = useState(() => new Date())
  const [view, setView] = useState({ picker, mode: startMode(picker) })
  if (view.picker !== picker) setView({ picker, mode: startMode(picker) })
  const mode = view.picker === picker ? view.mode : startMode(picker)
  const setMode = (next: Mode) => setView({ picker, mode: next })

  const focusCell = () => focusSoon(() => root.current?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]'))
  // The cell to focus is in the next picture of the grid.
  const pending = useRef(false)
  useLayoutEffect(() => {
    if (!pending.current) return
    pending.current = false
    focusCell()
  })
  useLayoutEffect(() => {
    if (focusRequest) focusCell()
  }, [focusRequest])

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const quarter = picker === 'quarter'
  const look = bemClasses(pickerCalendarRecipe, { columns: quarter && mode === 'month' ? 'four' : 'three' })

  // --- days
  const days = mode === 'date' ? monthGrid(year, month + 1, weekStart) : []
  const fullDate = mode === 'date' ? new Intl.DateTimeFormat(locale, { dateStyle: 'full' }) : null
  const from = rangeStart
  const to = rangeEnd ?? hover
  const bounds = from && to ? (compareDay(from, to) <= 0 ? [from, to] : [to, from]) : null
  function dayKeyDown(event: KeyboardEvent) {
    if (isChoice(event)) {
      event.preventDefault()
      if (!disabledDate(viewDate)) onPick(viewDate)
      return
    }
    const next = moveDay(event, viewDate, weekStart)
    if (!next) return
    event.preventDefault()
    pending.current = true
    go(next)
    onHover?.(next)
  }

  // --- months, quarters, years
  const firstYear = Math.floor(year / 10) * 10 - 1
  const cells =
    mode === 'year'
      ? Array.from({ length: 12 }, (_, i) => ({ key: `y${firstYear + i}`, label: String(firstYear + i), attr: { 'data-year': String(firstYear + i) }, date: new Date(firstYear + i, month, 1), outside: i === 0 || i === 11 }))
      : quarter
        ? [0, 1, 2, 3].map((q) => ({ key: `q${q}`, label: `Q${q + 1}`, attr: { 'data-quarter': `${year}-Q${q + 1}` }, date: new Date(year, q * 3, 1), outside: false }))
        : monthNames(locale, 'short').map((name, i) => ({ key: `m${i}`, label: name, attr: { 'data-month': `${year}-${String(i + 1).padStart(2, '0')}` }, date: new Date(year, i, 1), outside: false }))
  type Cell = (typeof cells)[number]
  const cellFocused = (c: Cell) => (mode === 'year' ? c.date.getFullYear() === year : quarter ? quarterOf(c.date) === quarterOf(viewDate) : c.date.getMonth() === month)
  const cellSelected = (c: Cell) => {
    if (!selected) return false
    if (mode === 'year') return selected.getFullYear() === c.date.getFullYear()
    return selected.getFullYear() === c.date.getFullYear() && (quarter ? quarterOf(selected) === quarterOf(c.date) : selected.getMonth() === c.date.getMonth())
  }
  // A month, quarter or year can be chosen unless the picker is for that unit and the page blocks its first day.
  const cellBlocked = (c: Cell) => {
    const own = (mode === 'year' && picker === 'year') || (mode === 'month' && (picker === 'month' || picker === 'quarter'))
    return own && disabledDate(c.date)
  }

  function activate(date: Date) {
    if (mode === 'year') {
      if (picker === 'year') return onPick(new Date(date.getFullYear(), 0, 1))
      go(new Date(date.getFullYear(), month, Math.min(viewDate.getDate(), new Date(date.getFullYear(), month + 1, 0).getDate())))
      pending.current = true
      setMode('month')
    } else if (picker === 'month' || picker === 'quarter') onPick(date)
    else {
      go(addMonths(new Date(year, month, viewDate.getDate()), date.getMonth() - month))
      pending.current = true
      setMode('date')
    }
  }
  function cellsKeyDown(event: KeyboardEvent) {
    if (isChoice(event)) {
      event.preventDefault()
      const c = cells.find(cellFocused)
      if (c && !cellBlocked(c)) activate(c.date)
      return
    }
    const years = mode === 'year'
    // One step is a year in the year grid, a quarter in the quarter grid and a month in the month grid; a row is three.
    const by = (n: number) => (years ? addYears(viewDate, n) : addMonths(viewDate, n * (quarter ? 3 : 1)))
    const row = quarter ? 1 : 3
    let next: Date | null = null
    if (event.key === 'ArrowLeft') next = by(-1)
    else if (event.key === 'ArrowRight') next = by(1)
    else if (event.key === 'ArrowUp') next = by(-row)
    else if (event.key === 'ArrowDown') next = by(row)
    else if (event.key === 'PageUp') next = addYears(viewDate, years ? -10 : -1)
    else if (event.key === 'PageDown') next = addYears(viewDate, years ? 10 : 1)
    if (!next) return
    event.preventDefault()
    pending.current = true
    go(next)
  }

  // --- header
  /** The month and the year button open their grid. The button itself goes away, so a focus on it moves into the grid. */
  function show(next: Mode) {
    if (root.current?.contains(document.activeElement)) pending.current = true
    setMode(next)
  }
  const label = (part: 'month' | 'year', name: string, text: string | number) => (
    <button type="button" className={look.parts.label} aria-label={name} data-part={part} onClick={() => show(part)}>
      {text}
    </button>
  )
  const decade = `${firstYear + 1} - ${firstYear + 10}`

  return (
    <div ref={root} className={look.root} data-part="calendar" data-mode={mode}>
      <div className={look.parts.header}>
        <span className={look.parts.side}>
          <button type="button" className={look.parts.jump} aria-label={mode === 'year' ? t('previous_decade', 'Previous decade') : t('previous_year', 'Previous year')} data-part="prev-year" onClick={() => go(addYears(viewDate, mode === 'year' ? -10 : -1))}>
            <Chevron className={look.parts.chevron} path="M10 5l-5 5 5 5M15 5l-5 5 5 5" />
          </button>
          {mode === 'date' && (
            <button type="button" className={look.parts.step} aria-label={t('previous_month', 'Previous month')} data-part="prev-month" onClick={() => go(addMonths(viewDate, -1))}>
              <Chevron className={look.parts.chevron} path="M12 5l-5 5 5 5" />
            </button>
          )}
        </span>
        <span id={headId} className={look.parts.title} aria-live="polite">
          {mode === 'date' ? (
            <>
              {label('month', t('choose_month', 'Choose a month'), monthNames(locale)[month]!)}
              {label('year', t('choose_year', 'Choose a year'), year)}
            </>
          ) : mode === 'month' ? (
            label('year', t('choose_year', 'Choose a year'), year)
          ) : (
            <span className={look.parts.decade} data-part="decade">{decade}</span>
          )}
        </span>
        <span className={look.parts.side}>
          {mode === 'date' && (
            <button type="button" className={look.parts.step} aria-label={t('next_month', 'Next month')} data-part="next-month" onClick={() => go(addMonths(viewDate, 1))}>
              <Chevron className={look.parts.chevron} path="M8 5l5 5-5 5" />
            </button>
          )}
          <button type="button" className={look.parts.jump} aria-label={mode === 'year' ? t('next_decade', 'Next decade') : t('next_year', 'Next year')} data-part="next-year" onClick={() => go(addYears(viewDate, mode === 'year' ? 10 : 1))}>
            <Chevron className={look.parts.chevron} path="M5 5l5 5-5 5M10 5l5 5-5 5" />
          </button>
        </span>
      </div>

      {mode === 'date' ? (
        <div key="days" role="grid" aria-labelledby={headId} className={look.parts.days} data-part="grid" onKeyDown={dayKeyDown} onMouseLeave={() => onHover?.(null)}>
          <div role="row" className={look.parts.weekdays}>
            {/* Large text in a narrow panel shows the one-letter name: the short names would run into each other. */}
            {weekdayNames(locale, weekStart).map((name, i) => (
              <span key={i} role="columnheader" aria-label={weekdayNames(locale, weekStart, 'long')[i]} className={look.parts.weekday}>
                <span className={look.parts['weekday-short']} data-part="weekday">{name}</span>
                <span className={look.parts['weekday-narrow']} aria-hidden="true">{weekdayNames(locale, weekStart, 'narrow')[i]}</span>
              </span>
            ))}
          </div>
          {Array.from({ length: 6 }, (_, r) => (
            <div key={r} role="row" className={look.parts.week}>
              {days.slice(r * 7, r * 7 + 7).map((d) => {
                const outside = d.getMonth() !== month
                const inRange = !!bounds && compareDay(d, bounds[0]!) >= 0 && compareDay(d, bounds[1]!) <= 0
                const edge = !!bounds && (isSameDay(d, bounds[0]!) || isSameDay(d, bounds[1]!))
                const picked = !!selected && isSameDay(d, selected)
                const chosen = picked || edge
                const blocked = disabledDate(d)
                const now = isSameDay(d, today)
                return (
                  <div
                    key={dayKey(d)}
                    role="gridcell"
                    className={bemClasses(pickerCellRecipe, { idle: !chosen, outside, 'in-range': inRange, selected: chosen, today: now, disabled: blocked }).root}
                    data-date={dayKey(d)}
                    data-outside={outside ? 'true' : undefined}
                    data-in-range={inRange ? 'true' : undefined}
                    data-range-edge={edge ? 'true' : undefined}
                    tabIndex={isSameDay(d, viewDate) ? 0 : -1}
                    aria-selected={picked}
                    aria-disabled={blocked ? 'true' : undefined}
                    aria-current={now ? 'date' : undefined}
                    aria-label={fullDate!.format(d)}
                    onClick={blocked ? undefined : () => onPick(d)}
                    onMouseEnter={onHover && (() => onHover(d))}
                    onFocus={onHover && (() => onHover(d))}
                  >
                    {d.getDate()}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      ) : (
        <div key="cells" role="grid" aria-labelledby={headId} className={look.parts.cells} data-part="grid" onKeyDown={cellsKeyDown}>
          {cells.map((c) => {
            const blocked = cellBlocked(c)
            return (
              <div
                key={c.key}
                role="gridcell"
                className={bemClasses(pickerCellRecipe, { idle: !cellSelected(c), wide: true, outside: c.outside, selected: cellSelected(c), disabled: blocked }).root}
                {...c.attr}
                tabIndex={cellFocused(c) ? 0 : -1}
                aria-selected={cellSelected(c)}
                aria-disabled={blocked ? 'true' : undefined}
                onClick={blocked ? undefined : () => activate(c.date)}
              >
                {c.label}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
