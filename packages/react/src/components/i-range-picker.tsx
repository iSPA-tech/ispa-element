'use client'

/*
 * What it does: Pair of fields that choose a start day and an end day from one calendar, with typing, presets and an optional time.
 * Needs: from @ispa-tech/element-css: picker.css, picker-panel.css, picker-calendar.css, picker-cell.css, range-picker.css,
 * with `showTime` also picker-time.css and picker-option.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/range-picker
 */
import { addDays, awaitsOtherEnd, bemClasses, formatDate, leavesWindow, pickerRecipe, rangePickerRecipe, readPickerText, startOfDay, weekStartOf, type Picker, isImeKey } from '@ispa-tech/element-core'
import { forwardRef, useId, useRef, useState, type CSSProperties, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { useField, useForwarded } from '../field'
import { CalendarPanel } from '../pickers/calendar-panel'
import { PickerShell } from '../pickers/picker-shell'
import { setsWidth } from '../sets-width'
import { TimePanel } from '../pickers/time-panel'
import { usePickerDraft } from '../pickers/use-picker-draft'
import type { IDatePickerTime } from './i-date-picker'

type OwnProps = 'value' | 'defaultValue' | 'onChange' | 'size' | 'type' | 'disabled' | 'readOnly' | 'placeholder' | 'onFocus' | 'onBlur' | 'className' | 'style'

/** `className` and `style` go to the root; every other attribute goes to the first input. */
export interface IRangePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, OwnProps> {
  value?: [Date | null, Date | null] | null
  /** Both dates, or null. An end that the page disabled with nothing in it is null in the pair. */
  onChange?: (value: [Date, Date] | null) => void
  format?: string
  /** Other formats that a person may type, such as `['D/M/YYYY', 'YYYYMMDD']`. The field always shows `format`. */
  inputFormats?: readonly string[]
  picker?: Picker
  showTime?: boolean | IDatePickerTime
  allowClear?: boolean
  placeholder?: [string, string]
  /** Between the two fields; an arrow when left out. */
  separator?: ReactNode
  presets?: Array<{ label: string; value: [Date, Date] }>
  disabledDate?: (date: Date) => boolean
  /** Both ends, or one of them. */
  disabled?: boolean | [boolean, boolean]
  /** The values show and take the focus, but cannot be changed: the panel does not open. */
  readOnly?: boolean
  size?: string
  /** `error` or `warning`. */
  status?: string
  locale?: string
  /** 0 Sunday to 6 Saturday; the default comes from the locale. */
  weekStart?: number
  onOpenChange?: (open: boolean) => void
  /** A range with a time was confirmed. */
  onOk?: (value: [Date, Date]) => void
  /** Why the typed text or the choice was not taken, as the field says it, and an empty string when that ends. For a page that sends without a form. */
  onTextError?: (message: string) => void
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  className?: string
  style?: CSSProperties
}

type End = 0 | 1
type Pair = [Date | null, Date | null]
const ENDS = [0, 1] as const
const DEFAULT_FORMAT: Record<Picker, string> = { date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY' }
const valid = (date: Date | null | undefined): Date | null => (date && !Number.isNaN(date.getTime()) ? new Date(date) : null)
const withTime = (day: Date, from: Date | null) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), from?.getHours() ?? 0, from?.getMinutes() ?? 0, from?.getSeconds() ?? 0)

export const IRangePicker = forwardRef(function IRangePicker({
  value, onChange, format, inputFormats, picker = 'date', showTime = false, allowClear = true, placeholder, separator, presets = [], disabledDate, disabled = false, readOnly = false,
  size, status, locale = 'en-US', weekStart, onOpenChange, onOk, onTextError, onFocus, onBlur, className, style, onClick, onKeyDown, ...rest
}: IRangePickerProps, ref: Ref<HTMLInputElement>) {
  const { t } = useIspaConfig()
  const panelId = useId()
  const field = useField({ ...rest, status })
  // The id and the page's own attributes belong to the first field; the state and the message of the item to both.
  const second = { ...useField({ status }).aria, id: undefined }
  const inputs = useRef<Array<HTMLInputElement | null>>([null, null])
  // Two callbacks that stay the same: a new one at each render would empty the ref of the page in between.
  const [, setFirst] = useForwarded(ref)
  const [setStart] = useState(() => (el: HTMLInputElement | null) => {
    inputs.current[0] = el
    setFirst(el)
  })
  const [setEnd] = useState(() => (el: HTMLInputElement | null) => void (inputs.current[1] = el))
  const firstDay = weekStart ?? weekStartOf(locale)
  const time = showTime && picker === 'date' ? { format: 'HH:mm:ss', ...(typeof showTime === 'object' ? showTime : {}) } : null
  const displayFormat = format || (time ? `YYYY-MM-DD ${time.format}` : (DEFAULT_FORMAT[picker] ?? DEFAULT_FORMAT.date))
  const show = (date: Date | null) => (date ? formatDate(date, displayFormat, locale) : '')
  const blocked = (date: Date) => disabledDate?.(date) === true
  const committed: Pair = [valid(value?.[0]), valid(value?.[1])]
  const off = (end: End) => (Array.isArray(disabled) ? disabled[end] === true : disabled)
  const allOff = off(0) && off(1)

  const [active, setActiveState] = useState<End>(0)
  // Handlers that run one after another read it before the next render.
  const activeNow = useRef<End>(0)
  const setActive = (end: End) => {
    activeNow.current = end
    setActiveState(end)
  }
  const draft = usePickerDraft({
    count: 2,
    inputs: () => inputs.current,
    off: allOff || readOnly,
    onTextError,
    errorId: `${panelId}-error`,
    value: () => committed,
    show,
    read: (raw, end) => readPickerText(raw, { format: displayFormat, inputFormats: picker === 'week' ? [] : inputFormats, blocked, current: committed[end], locale, text: t }),
    blocked: (date) => (blocked(date) ? t('ispa.datepicker.blocked', 'This date is not available') : ''),
    incomplete: () => t('ispa.rangepicker.incomplete', 'Enter both dates'),
    backwards: ([start, end]) => (start && end && start > end && (off(0) || off(1)) ? t('ispa.timepicker.end_before_start', 'The end is before the start') : ''),
    order: ([start, end]) => (start && end && start > end ? [end, start] : [start, end]),
    allowClear: () => allowClear,
    closed: off,
    awaits: (pair, end) => awaitsOtherEnd(pair, committed, end),
    commit: (pair) => onChange?.(pair.some(Boolean) ? (pair as [Date, Date]) : null),
  })
  const { isOpen, openNow } = draft
  const pending = draft.pending()
  const [viewDate, setViewDate] = useState(() => startOfDay(new Date()))
  const [hover, setHover] = useState<Date | null>(null)
  const [focusRequest, setFocusRequest] = useState(0)

  function setOpen(next: boolean, which: End = activeNow.current) {
    if (next && (allOff || readOnly)) return
    if (next) setActive(which)
    const turned = draft.setOpen(next)
    const held = draft.pending()
    // A missing end opens on the month of the other one.
    const date = next ? (held[which] ?? (turned ? (held[which ? 0 : 1] ?? startOfDay(new Date())) : committed[which])) : null
    if (date) setViewDate(date)
    if (!turned) return
    if (next) {
      setHover(null)
      setFocusRequest(0)
    }
    onOpenChange?.(next)
  }
  const close = () => {
    setOpen(false)
    inputs.current[activeNow.current]?.focus()
  }

  function pick(date: Date) {
    if (picker === 'week') date = addDays(date, -((date.getDay() - firstDay + 7) % 7))
    setViewDate(date)
    const end = activeNow.current
    if (time) date = withTime(date, draft.pending()[end] ?? committed[end])
    const next = draft.chooseDay(end, date)
    if (next >= 0) setActive(next as End)
    else if (!time) {
      // With a time, OK commits once both have a day and a time.
      draft.commit(draft.pending())
      close()
    }
  }
  const changeTime = (date: Date) => draft.take(activeNow.current, ([start, end]) => (activeNow.current ? [start, date] : [date, end]))
  function confirm() {
    const pair = draft.confirm()
    if (!pair) return
    onOk?.(pair as [Date, Date])
    close()
  }
  function usePreset(preset: [Date, Date]) {
    const start = valid(preset[0])
    const end = valid(preset[1])
    if (!start || !end) return
    draft.commit([start, end])
    close()
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>, end: End) {
    onKeyDown?.(event)
    if (isImeKey(event.nativeEvent) || off(end)) return
    if (event.key === 'ArrowDown' && !event.altKey) {
      event.preventDefault()
      setOpen(true, end)
      setFocusRequest((n) => n + 1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (!readOnly && draft.unread(end)) draft.read(end)
      else if (draft.chosen()) {
        draft.submit()
        if (!draft.message()) setOpen(false)
      } else setOpen(!openNow.current, end)
    } else if (event.key === 'Escape' && !openNow.current && draft.ahead()) {
      // With the panel closed: only the text goes back, and a dialog around the field stays open.
      event.preventDefault()
      event.stopPropagation()
      draft.cancel()
    }
  }
  function blur(event: FocusEvent<HTMLInputElement>, end: End) {
    if ((event.relatedTarget as HTMLElement | null)?.closest('.ispa-picker-panel')) return
    if (!readOnly && !leavesWindow(event.currentTarget)) {
      if (!inputs.current.includes(event.relatedTarget as HTMLInputElement | null)) draft.settle()
      else if (draft.unread(end)) draft.read(end)
    }
    onBlur?.(event)
  }

  const open = isOpen && !allOff && !readOnly
  const look = bemClasses(rangePickerRecipe).parts
  const inputClass = bemClasses(pickerRecipe).parts.input
  const names = [placeholder?.[0] || t('ispa.rangepicker.start', 'Start date'), placeholder?.[1] || t('ispa.rangepicker.end', 'End date')] as const

  return (
    <PickerShell
      open={open}
      size={size}
      status={draft.invalid ? 'error' : field.status}
      {...draft.shell}
      disabled={allOff}
      extraClass={bemClasses(rangePickerRecipe, { sized: !setsWidth(className) }).root}
      className={className}
      style={style}
      canClear={allowClear && (committed[0] !== null || committed[1] !== null) && !allOff && !readOnly}
      clearLabel={t('ispa.datepicker.clear', 'Clear')}
      panelId={panelId}
      panelLabel={t('ispa.datepicker.calendar', 'Calendar')}
      onClose={(how) => {
        // Tab may only go to the other field: the blur decides.
        if (how === 'tab') draft.keep()
        else draft.submit()
        setOpen(false)
      }}
      onEscape={() => {
        draft.cancel()
        close()
      }}
      onLeave={() => {
        draft.keep()
        close()
      }}
      onClear={() => {
        draft.commit([null, null])
        setOpen(false)
      }}
      panel={
        <div className={look.body}>
          {presets.length > 0 && (
            <div className={look.presets} role="group" aria-label={t('ispa.datepicker.presets', 'Presets')} data-part="presets">
              {presets.map((preset) => (
                <button key={preset.label} type="button" className={look.preset} data-part="preset" onClick={() => usePreset(preset.value)}>
                  {preset.label}
                </button>
              ))}
            </div>
          )}
          <div className={look.main}>
            <div className={look.panels}>
              <CalendarPanel
                picker={picker}
                viewDate={viewDate}
                selected={null}
                rangeStart={pending[0]}
                rangeEnd={pending[1]}
                hover={pending[0] && !pending[1] ? hover : null}
                onHover={setHover}
                disabledDate={blocked}
                locale={locale}
                weekStart={firstDay}
                focusRequest={focusRequest}
                onViewDate={setViewDate}
                onPick={pick}
              />
              {time && <TimePanel {...time} value={pending[active]} onChange={changeTime} />}
            </div>
            {time && (
              <div className={look.footer} data-part="footer">
                <button type="button" className={look.ok} disabled={!draft.complete()} data-part="ok" onClick={confirm}>
                  {t('ispa.datepicker.ok', 'OK')}
                </button>
              </div>
            )}
          </div>
        </div>
      }
    >
      {ENDS.map((end) => [
        end === 1 && (
          <span key="separator" className={look.separator} aria-hidden="true" data-part="separator">
            {separator || (
              <svg className={look.arrow} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 10h14M12 5l5 5-5 5" />
              </svg>
            )}
          </span>
        ),
        <input
          key={end}
          {...(end === 0 ? { ...rest, ...field.aria, ...draft.aria(0, field.aria['aria-describedby']) } : { ...second, ...draft.aria(1, second['aria-describedby']) })}
          ref={end ? setEnd : setStart}
          className={cx(inputClass, isOpen && active === end && look.current)}
          value={draft.text(end)}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={names[end]}
          placeholder={names[end]}
          disabled={off(end)}
          readOnly={readOnly}
          data-part={end === 0 ? 'start' : 'end'}
          onChange={(event) => draft.input(end, event.target.value)}
          onClick={(event) => {
            onClick?.(event)
            setOpen(true, end)
          }}
          onKeyDown={(event) => keyDown(event, end)}
          onFocus={onFocus}
          onBlur={(event) => blur(event, end)}
        />,
      ])}
    </PickerShell>
  )
})
