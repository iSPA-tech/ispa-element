'use client'

/*
 * What it does: Pair of fields that choose a start day and an end day from one calendar, with typing, presets and an optional time.
 * Needs: from @ispa-tech/element-css: picker.css, picker-panel.css, picker-calendar.css, picker-cell.css, range-picker.css,
 * with `showTime` also picker-time.css and picker-option.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/range-picker
 */
import { addDays, bemClasses, formatDate, parseDate, pickerRecipe, rangePickerRecipe, startOfDay, weekStartOf, type Picker } from '@ispa-tech/element-core'
import { forwardRef, useId, useRef, useState, type CSSProperties, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { useField, useForwarded } from '../field'
import { CalendarPanel } from '../pickers/calendar-panel'
import { PickerShell, setsWidth } from '../pickers/picker-shell'
import { TimePanel } from '../pickers/time-panel'
import type { IDatePickerTime } from './i-date-picker'

type OwnProps = 'value' | 'defaultValue' | 'onChange' | 'size' | 'type' | 'disabled' | 'readOnly' | 'placeholder' | 'onFocus' | 'onBlur' | 'className' | 'style'

/** `className` and `style` go to the root; every other attribute goes to the first input. */
export interface IRangePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, OwnProps> {
  value?: [Date | null, Date | null] | null
  onChange?: (value: [Date, Date] | null) => void
  format?: string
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

/** State that handlers running one after another read before the next render. */
function useLive<T>(initial: T) {
  const [state, setState] = useState(initial)
  const now = useRef(state)
  const set = (next: T) => {
    now.current = next
    setState(next)
  }
  return [state, now, set] as const
}

export const IRangePicker = forwardRef(function IRangePicker({
  value, onChange, format, picker = 'date', showTime = false, allowClear = true, placeholder, separator, presets = [], disabledDate, disabled = false, readOnly = false,
  size, status, locale = 'en-US', weekStart, onOpenChange, onOk, onFocus, onBlur, className, style, onClick, onKeyDown, ...rest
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

  const [isOpen, openNow, setIsOpen] = useLive(false)
  const [active, activeNow, setActive] = useLive<End>(0)
  const [pending, pendingNow, setPending] = useLive<Pair>([null, null])
  // One end typed while the other is still missing: it stays in its field, with no value yet, until the other end is known.
  const committedKey = `${committed[0]?.getTime()}|${committed[1]?.getTime()}`
  const [, typedNow, setTyped] = useLive<{ key: string; pair: Pair } | null>(null)
  // Typed text that was not read yet; it goes when the fields would show something else.
  const [, editNow, setEdit] = useLive<{ key: string; texts: [string, string] } | null>(null)
  const [viewDate, setViewDate] = useState(() => startOfDay(new Date()))
  const [hover, setHover] = useState<Date | null>(null)
  const [focusRequest, setFocusRequest] = useState(0)

  // The fields show the pair being chosen while the panel is open, and the value (or the half that was typed) otherwise.
  const valueNow = (): Pair => (typedNow.current?.key === committedKey ? typedNow.current.pair : committed)
  const shownNow = (): Pair => (openNow.current ? pendingNow.current : valueNow())
  const keyOf = (pair: Pair) => `${pair[0]?.getTime()}|${pair[1]?.getTime()}|${displayFormat}|${locale}`
  const textsNow = (): [string, string] => {
    const pair = shownNow()
    return editNow.current?.key === keyOf(pair) ? editNow.current.texts : [show(pair[0]), show(pair[1])]
  }
  const texts = textsNow()

  function setOpen(next: boolean, which: End = activeNow.current) {
    if (next && (allOff || readOnly)) return
    if (next) setActive(which)
    if (next === openNow.current) {
      const date = next ? (pendingNow.current[which] ?? committed[which]) : null
      if (date) setViewDate(date)
      return
    }
    if (next) {
      const pair: Pair = [...valueNow()]
      setPending(pair)
      setViewDate(pair[which] ?? startOfDay(new Date()))
      setHover(null)
      setFocusRequest(0)
    }
    setIsOpen(next)
    onOpenChange?.(next)
  }
  const close = () => {
    setOpen(false)
    inputs.current[activeNow.current]?.focus()
  }

  function commit(pair: [Date, Date] | null) {
    setTyped(null)
    setEdit(null)
    if (!pair) {
      setPending([null, null])
      onChange?.(null)
      return null
    }
    const sorted: [Date, Date] = pair[0] > pair[1] ? [pair[1], pair[0]] : pair
    setPending(sorted)
    onChange?.(sorted)
    return sorted
  }
  function set(date: Date) {
    const end = activeNow.current
    // A new start asks for a new end, unless the end was chosen first.
    const next: Pair = end === 0 ? [date, pendingNow.current[0] ? null : pendingNow.current[1]] : [pendingNow.current[0], date]
    setPending(next)
    setTyped(null)
    setEdit(null)
    if (next[0] && next[1]) {
      if (time) return // OK commits once both have a day and a time
      commit([next[0], next[1]])
      close()
    } else setActive(end === 0 ? 1 : 0)
  }
  function pick(date: Date) {
    if (picker === 'week') date = addDays(date, -((date.getDay() - firstDay + 7) % 7))
    setViewDate(date)
    set(time ? withTime(date, pendingNow.current[activeNow.current] ?? committed[activeNow.current]) : date)
  }
  function changeTime(date: Date) {
    const next: Pair = [...pendingNow.current]
    next[activeNow.current] = date
    setPending(next)
  }
  function confirm() {
    const [start, end] = pendingNow.current
    if (!start || !end) return
    const sorted = commit([start, end])!
    onOk?.(sorted)
    close()
  }
  function usePreset(preset: [Date, Date]) {
    const start = valid(preset[0])
    const end = valid(preset[1])
    if (!start || !end) return
    commit([start, end])
    close()
  }

  // Typing: Enter and leaving a field read its text; text that does not fit goes back to what the field showed.
  function readText(end: End) {
    const all = textsNow()
    const raw = all[end].trim()
    // Emptying both fields clears the value; emptying one goes back.
    if (!raw && allowClear && !all[end === 0 ? 1 : 0].trim()) {
      commit(null)
      return
    }
    const date = raw ? parseDate(raw, displayFormat) : null
    const next: Pair = [...shownNow()]
    setEdit(null)
    if (!date || blocked(date)) return
    next[end] = date
    // Out of order with the old value of the other end: a new range is being typed. Swapping now would put the old date where nobody typed it.
    const other = end === 0 ? 1 : 0
    const halfway = !!next[0] && !!next[1] && next[0] > next[1] && next[other]!.getTime() === committed[other]?.getTime()
    if (next[0] && next[1] && !halfway) commit([next[0], next[1]])
    else {
      setTyped({ key: committedKey, pair: next })
      setPending(next)
    }
  }
  const changedText = (end: End) => textsNow()[end].trim() !== show(shownNow()[end])
  /** The focus leaves the control: a pair that waited for its other end is the value now. */
  function commitTyped() {
    const [from, to] = typedNow.current?.key === committedKey ? typedNow.current.pair : [null, null]
    if (from && to) commit([from, to])
  }
  // Closing shows the value again, so the text typed so far is read first.
  function dismiss() {
    if (!readOnly) for (const end of ENDS) if (changedText(end)) readText(end)
    setOpen(false)
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>, end: End) {
    onKeyDown?.(event)
    if (event.nativeEvent.isComposing || off(end)) return
    if (event.key === 'ArrowDown' && !event.altKey) {
      event.preventDefault()
      setOpen(true, end)
      setFocusRequest((n) => n + 1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (!readOnly && changedText(end)) readText(end)
      else setOpen(!openNow.current, end)
    }
  }
  function blur(event: FocusEvent<HTMLInputElement>, end: End) {
    if ((event.relatedTarget as HTMLElement | null)?.closest('.ispa-picker-panel')) return
    if (!readOnly && changedText(end)) readText(end)
    if (!inputs.current.includes(event.relatedTarget as HTMLInputElement | null)) commitTyped()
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
      status={field.status}
      disabled={allOff}
      extraClass={bemClasses(rangePickerRecipe, { sized: !setsWidth(className) }).root}
      className={className}
      style={style}
      canClear={allowClear && (committed[0] !== null || committed[1] !== null) && !allOff && !readOnly}
      clearLabel={t('ispa.datepicker.clear', 'Clear')}
      panelId={panelId}
      panelLabel={t('ispa.datepicker.calendar', 'Calendar')}
      onClose={() => {
        dismiss()
        // A press outside while the focus is in the panel: no field will blur.
        if (!inputs.current.includes(document.activeElement as HTMLInputElement | null)) commitTyped()
      }}
      onEscape={() => {
        setTyped(null)
        close()
      }}
      onLeave={() => {
        dismiss()
        inputs.current[activeNow.current]?.focus()
      }}
      onClear={() => {
        commit(null)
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
                <button type="button" className={look.ok} disabled={!(pending[0] && pending[1])} data-part="ok" onClick={confirm}>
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
          {...(end === 0 ? { ...rest, ...field.aria } : second)}
          ref={end ? setEnd : setStart}
          className={cx(inputClass, isOpen && active === end && look.current)}
          value={texts[end]}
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
          onChange={(event) => {
            const next = textsNow().slice() as [string, string]
            next[end] = event.target.value
            setEdit({ key: keyOf(shownNow()), texts: next })
          }}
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
