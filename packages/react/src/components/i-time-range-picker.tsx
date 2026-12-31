'use client'

/*
 * What it does: Pair of fields that choose a start time and an end time of day, with the columns of the time picker.
 * Needs: from @ispa-tech/element-css: picker.css, picker-panel.css, picker-time.css, picker-option.css,
 * time-range-picker.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/time-range-picker
 */
import { awaitsOtherEnd, bemClasses, formatDate, leavesWindow, pickerRecipe, readPickerText, secondOfDay as seconds, timeRangePickerRecipe, isImeKey } from '@ispa-tech/element-core'
import { forwardRef, useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type Ref } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { useField, useForwarded } from '../field'
import { PickerShell } from '../pickers/picker-shell'
import { setsWidth } from '../sets-width'
import { TimePanel } from '../pickers/time-panel'
import { usePickerDraft } from '../pickers/use-picker-draft'

type OwnProps = 'value' | 'defaultValue' | 'onChange' | 'size' | 'type' | 'disabled' | 'readOnly' | 'placeholder' | 'onFocus' | 'onBlur' | 'className' | 'style'

/** `className` and `style` go to the root; every other attribute goes to the first input. */
export interface ITimeRangePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, OwnProps> {
  /** Only the time of day of the two dates counts. */
  value?: [Date | null, Date | null] | null
  /** Both dates, or null. An end that the page disabled with nothing in it is null in the pair. */
  onChange?: (value: [Date, Date] | null) => void
  format?: string
  use12Hours?: boolean
  hourStep?: number
  minuteStep?: number
  secondStep?: number
  allowClear?: boolean
  placeholder?: [string, string]
  /** Between the two fields; an arrow when left out. */
  separator?: string
  /** Keep an end before the start as entered, and say "Next day", for a shift over midnight. Wins over `autoSwap`. */
  allowOvernight?: boolean
  /** An end before the start: `true` swaps the two and says "Swapped"; `false` keeps them in the fields, marks the end and gives no value. Left out, the two swap without a word. */
  autoSwap?: boolean
  /** Both ends, or one of them. */
  disabled?: boolean | [boolean, boolean]
  /** The values show and take the focus, but cannot be changed: the panel does not open. */
  readOnly?: boolean
  size?: string
  /** `error` or `warning`. */
  status?: string
  locale?: string
  onOpenChange?: (open: boolean) => void
  /** The pair was confirmed with OK. */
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
const valid = (date: Date | null | undefined): Date | null => (date && !Number.isNaN(date.getTime()) ? new Date(date) : null)

export const ITimeRangePicker = forwardRef(function ITimeRangePicker({
  value, onChange, format = 'HH:mm:ss', use12Hours = false, hourStep = 1, minuteStep = 1, secondStep = 1, allowClear = true, placeholder, separator, allowOvernight = false, autoSwap, disabled = false,
  readOnly = false, size, status, locale = 'en-US', onOpenChange, onOk, onTextError, onFocus, onBlur, className, style, onClick, onKeyDown, ...rest
}: ITimeRangePickerProps, ref: Ref<HTMLInputElement>) {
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
  const show = (date: Date | null) => (date ? formatDate(date, format, locale) : '')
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
  const reversed = ([from, to]: Pair) => !!from && !!to && seconds(from) > seconds(to)
  /** An end before the start that the page does not want: it stays as entered and is not a value. */
  const refused = (pair: Pair) => !allowOvernight && autoSwap === false && reversed(pair)
  const orderError = (pair: Pair) => (refused(pair) ? t('ispa.timepicker.end_before_start', 'The end is before the start') : '')
  const [swapped, setSwapped] = useState(false)
  const draft = usePickerDraft({
    count: 2,
    inputs: () => inputs.current,
    off: allOff || readOnly,
    onTextError,
    errorId: `${panelId}-error`,
    value: () => committed,
    show,
    read: (raw, end) => readPickerText(raw, { format, kind: 'timepicker', current: committed[end], locale, text: t }),
    incomplete: () => t('ispa.timepicker.incomplete', 'Enter both times'),
    // An end that the page fixed is not swapped either.
    backwards: (pair) => orderError(pair) || (!allowOvernight && reversed(pair) && (off(0) || off(1)) ? t('ispa.timepicker.end_before_start', 'The end is before the start') : ''),
    also: orderError,
    order: (pair) => (!allowOvernight && reversed(pair) ? [pair[1], pair[0]] : pair),
    allowClear: () => allowClear,
    closed: off,
    awaits: (pair, end) => !allowOvernight && awaitsOtherEnd(pair, committed, end, seconds),
    commit: (pair, entered) => {
      setSwapped(pair[0] !== entered[0])
      onChange?.(pair.some(Boolean) ? (pair as [Date, Date]) : null)
    },
  })
  const { isOpen, openNow } = draft
  const pending = draft.pending()
  const [focusRequest, setFocusRequest] = useState(0)
  // It is said of the pair in the fields: without a value there is none, also when the page took the value away.
  const hasPair = committed[0] !== null && committed[1] !== null
  useEffect(() => {
    if (!hasPair) setSwapped(false)
  }, [hasPair])

  function setOpen(next: boolean, which: End = activeNow.current) {
    if (next && (allOff || readOnly)) return
    if (next) setActive(which)
    if (!draft.setOpen(next)) return
    if (next) {
      setFocusRequest(0)
      setSwapped(false)
    }
    onOpenChange?.(next)
  }
  const close = () => {
    setOpen(false)
    inputs.current[activeNow.current]?.focus()
  }
  const changeTime = (date: Date) => draft.take(activeNow.current, ([start, end]) => (activeNow.current ? [start, date] : [date, end]))
  // OK on the start moves to the end, unless the page fixed it; OK on the end commits the pair.
  function confirm() {
    if (!draft.pending()[activeNow.current]) return
    if (activeNow.current === 0 && !off(1)) {
      setActive(1)
      // By keyboard the focus goes to the columns of the end (OK is off until a time is chosen in them).
      if (document.activeElement?.closest('.ispa-picker-panel')) setFocusRequest((n) => n + 1)
      return
    }
    const pair = draft.confirm()
    if (!pair) return
    onOk?.(pair as [Date, Date])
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
  const look = bemClasses(timeRangePickerRecipe).parts
  const inputClass = bemClasses(pickerRecipe).parts.input
  const now = draft.shown()
  // The line after the end is there from the start, empty, so that a screen reader hears it change.
  const says = allowOvernight || autoSwap === true
  const hint = allowOvernight ? (reversed(now) ? t('ispa.timepicker.next_day', 'Next day') : '') : swapped && !draft.typed() ? t('ispa.timepicker.swapped', 'Swapped') : ''
  const hintId = `${panelId}-hint`
  const describedBy = [second['aria-describedby'], hint && says && hintId].filter(Boolean).join(' ') || undefined
  const names = [placeholder?.[0] || t('ispa.timepicker.start', 'Start time'), placeholder?.[1] || t('ispa.timepicker.end', 'End time')] as const

  return (
    <PickerShell
      open={open}
      size={size}
      status={draft.invalid ? 'error' : field.status}
      {...draft.shell}
      disabled={allOff}
      extraClass={bemClasses(timeRangePickerRecipe, { sized: !setsWidth(className) }).root}
      className={className}
      style={style}
      icon="clock"
      canClear={allowClear && (committed[0] !== null || committed[1] !== null) && !allOff && !readOnly}
      clearLabel={t('ispa.timepicker.clear', 'Clear')}
      panelId={panelId}
      panelLabel={t('ispa.timepicker.panel', 'Time')}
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
          <TimePanel
            value={pending[active]}
            format={format}
            use12Hours={use12Hours}
            hourStep={hourStep}
            minuteStep={minuteStep}
            secondStep={secondStep}
            focusRequest={focusRequest}
            onChange={changeTime}
          />
          <div className={look.footer} data-part="footer">
            <button type="button" className={look.ok} disabled={!pending[active] || (active === 1 && refused(pending))} data-part="ok" onClick={confirm}>
              {t('ispa.datepicker.ok', 'OK')}
            </button>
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
          {...(end === 0 ? { ...rest, ...field.aria, ...draft.aria(0, field.aria['aria-describedby']) } : { ...second, 'aria-describedby': describedBy, ...draft.aria(1, describedBy, draft.problems[1] !== '' || refused(now)) })}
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
      {says && (
        <span id={hintId} className={hint ? look.hint : undefined} aria-live="polite" data-part="hint">
          {hint}
        </span>
      )}
    </PickerShell>
  )
})
