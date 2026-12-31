'use client'

/*
 * What it does: Field that chooses a day, week, month, quarter or year from a calendar, with typing, presets and an optional time.
 * Needs: from @ispa-tech/element-css: picker.css, picker-panel.css, picker-calendar.css, picker-cell.css, date-picker.css,
 * with `showTime` also picker-time.css and picker-option.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/date-picker
 */
import { addDays, bemClasses, datePickerRecipe, formatDate, pickerRecipe, readPickerText, startOfDay, weekStartOf, type Picker, isImeKey } from '@ispa-tech/element-core'
import { forwardRef, useId, useState, type CSSProperties, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type Ref } from 'react'
import { useIspaConfig } from '../config'
import { useField, useForwarded } from '../field'
import { CalendarPanel } from '../pickers/calendar-panel'
import { PickerShell } from '../pickers/picker-shell'
import { setsWidth } from '../sets-width'
import { TimePanel } from '../pickers/time-panel'
import { usePickerDraft } from '../pickers/use-picker-draft'

export interface IDatePickerTime {
  format?: string
  use12Hours?: boolean
  hourStep?: number
  minuteStep?: number
  secondStep?: number
}

type OwnProps = 'value' | 'defaultValue' | 'onChange' | 'size' | 'type' | 'disabled' | 'readOnly' | 'placeholder' | 'onFocus' | 'onBlur' | 'className' | 'style'

/** `className` and `style` go to the root; every other attribute goes to the input. */
export interface IDatePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, OwnProps> {
  value?: Date | null
  /** `text` is the value as the field shows it. */
  onChange?: (value: Date | null, text: string) => void
  format?: string
  /** Other formats that a person may type, such as `['D/M/YYYY', 'YYYYMMDD']`. The field always shows `format`. */
  inputFormats?: readonly string[]
  picker?: Picker
  showTime?: boolean | IDatePickerTime
  allowClear?: boolean
  placeholder?: string
  presets?: Array<{ label: string; value: Date }>
  disabledDate?: (date: Date) => boolean
  disabled?: boolean
  /** The value shows and takes the focus, but cannot be changed: the panel does not open. */
  readOnly?: boolean
  size?: string
  /** `error` or `warning`. */
  status?: string
  locale?: string
  /** 0 Sunday to 6 Saturday; the default comes from the locale. */
  weekStart?: number
  onOpenChange?: (open: boolean) => void
  /** A value with a time was confirmed. */
  onOk?: (value: Date) => void
  /** Why the typed text or the choice was not taken, as the field says it, and an empty string when that ends. For a page that sends without a form. */
  onTextError?: (message: string) => void
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  className?: string
  style?: CSSProperties
}

const DEFAULT_FORMAT: Record<Picker, string> = { date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY' }
const valid = (date: Date | null | undefined): Date | null => (date && !Number.isNaN(date.getTime()) ? new Date(date) : null)
const withTime = (day: Date, from: Date | null) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), from?.getHours() ?? 0, from?.getMinutes() ?? 0, from?.getSeconds() ?? 0)

export const IDatePicker = forwardRef(function IDatePicker({
  value, onChange, format, inputFormats, picker = 'date', showTime = false, allowClear = true, placeholder, presets = [], disabledDate, disabled = false, readOnly = false,
  size, status, locale = 'en-US', weekStart, onOpenChange, onOk, onTextError, onFocus, onBlur, className, style, onClick, onKeyDown, ...rest
}: IDatePickerProps, ref: Ref<HTMLInputElement>) {
  const { t } = useIspaConfig()
  const panelId = useId()
  const field = useField({ ...rest, status })
  const [input, setInput] = useForwarded(ref)
  const committed = valid(value)
  const firstDay = weekStart ?? weekStartOf(locale)
  const time = showTime && picker === 'date' ? { format: 'HH:mm:ss', ...(typeof showTime === 'object' ? showTime : {}) } : null
  const displayFormat = format || (time ? `YYYY-MM-DD ${time.format}` : (DEFAULT_FORMAT[picker] ?? DEFAULT_FORMAT.date))
  const show = (date: Date | null) => (date ? formatDate(date, displayFormat, locale) : '')
  const blocked = (date: Date) => disabledDate?.(date) === true

  const draft = usePickerDraft({
    count: 1,
    inputs: () => [input.current],
    off: disabled || readOnly,
    onTextError,
    errorId: `${panelId}-error`,
    value: () => [committed, null],
    show,
    read: (raw) => readPickerText(raw, { format: displayFormat, inputFormats: picker === 'week' ? [] : inputFormats, blocked, current: committed, locale, text: t }),
    blocked: (date) => (blocked(date) ? t('ispa.datepicker.blocked', 'This date is not available') : ''),
    allowClear: () => allowClear,
    commit: ([date]) => onChange?.(date, show(date)),
  })
  const { isOpen, openNow } = draft
  // What the open panel works on. OK confirms it.
  const [pending] = draft.pending()
  const [viewDate, setViewDate] = useState(() => startOfDay(new Date()))
  const [focusRequest, setFocusRequest] = useState(0)

  function setOpen(next: boolean) {
    if ((next && (disabled || readOnly)) || !draft.setOpen(next)) return
    if (next) {
      setViewDate(committed ?? startOfDay(new Date()))
      setFocusRequest(0)
    }
    onOpenChange?.(next)
  }
  const close = () => {
    setOpen(false)
    input.current?.focus()
  }
  // Escape drops the choice and the typed text, so that leaving the field afterwards does not read them.
  const escape = () => {
    draft.cancel()
    close()
  }
  const setDraft = (date: Date) => draft.take(0, () => [date, null])
  function pick(date: Date) {
    if (picker === 'week') date = addDays(date, -((date.getDay() - firstDay + 7) % 7))
    setViewDate(date)
    if (time) {
      setDraft(withTime(date, pending ?? committed))
      return
    }
    draft.commit([picker === 'date' ? withTime(date, committed) : date, null])
    close()
  }
  function confirm() {
    const [date] = draft.confirm() ?? []
    if (!date) return
    onOk?.(date)
    close()
  }
  function now() {
    const date = new Date()
    if (blocked(date)) return
    if (time) setDraft(date)
    else pick(date)
  }
  function usePreset(date: Date) {
    const next = valid(date)
    if (!next) return
    draft.commit([next, null])
    close()
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event)
    if (disabled || isImeKey(event.nativeEvent)) return
    if (event.key === 'ArrowDown' && !event.altKey) {
      event.preventDefault()
      setOpen(true)
      setFocusRequest((n) => n + 1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (!readOnly && draft.unread(0)) draft.read(0)
      else if (draft.chosen()) {
        draft.submit()
        if (!draft.message()) setOpen(false)
      } else setOpen(!openNow.current)
    } else if (event.key === 'Escape' && !openNow.current && draft.ahead()) {
      // With the panel closed: only the text goes back, and a dialog around the field stays open.
      event.preventDefault()
      event.stopPropagation()
      draft.cancel()
    }
  }
  function blur(event: FocusEvent<HTMLInputElement>) {
    if ((event.relatedTarget as HTMLElement | null)?.closest('.ispa-picker-panel')) return
    if (!openNow.current && !readOnly) draft.settle()
    onBlur?.(event)
  }

  const open = isOpen && !disabled && !readOnly
  const sized = !setsWidth(className)
  const look = bemClasses(datePickerRecipe).parts
  return (
    <PickerShell
      open={open}
      size={size}
      status={draft.invalid ? 'error' : field.status}
      {...draft.shell}
      disabled={disabled}
      extraClass={bemClasses(datePickerRecipe, { sized }).root}
      className={className}
      style={style}
      canClear={allowClear && committed !== null && !disabled && !readOnly}
      clearLabel={t('ispa.datepicker.clear', 'Clear')}
      panelId={panelId}
      panelLabel={t('ispa.datepicker.calendar', 'Calendar')}
      onClose={() => {
        draft.submit()
        setOpen(false)
      }}
      onEscape={escape}
      onLeave={() => {
        draft.submit()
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
                selected={time ? pending : committed}
                disabledDate={blocked}
                locale={locale}
                weekStart={firstDay}
                focusRequest={focusRequest}
                onViewDate={setViewDate}
                onPick={pick}
              />
              {time && <TimePanel {...time} value={pending ?? committed} onChange={setDraft} />}
            </div>
            {picker === 'date' && (
              <div className={look.footer} data-part="footer">
                <button type="button" className={look.today} data-part="today" onClick={now}>
                  {time ? t('ispa.timepicker.now', 'Now') : t('ispa.datepicker.today', 'Today')}
                </button>
                {time && (
                  <button type="button" className={look.ok} disabled={!(pending ?? committed)} data-part="ok" onClick={confirm}>
                    {t('ispa.datepicker.ok', 'OK')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      }
    >
      <input
        {...rest}
        {...field.aria}
        {...draft.aria(0, field.aria['aria-describedby'])}
        ref={setInput}
        className={bemClasses(pickerRecipe).parts.input}
        value={draft.text(0)}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={panelId}
        placeholder={placeholder || t('ispa.datepicker.placeholder', 'Select date')}
        disabled={disabled}
        readOnly={readOnly}
        data-part="input"
        onChange={(event) => draft.input(0, event.target.value)}
        onClick={(event) => {
          onClick?.(event)
          setOpen(true)
        }}
        onKeyDown={keyDown}
        onFocus={onFocus}
        onBlur={blur}
      />
    </PickerShell>
  )
})
