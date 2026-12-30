'use client'

/*
 * What it does: Pair of fields that choose a start time and an end time of day, with the columns of the time picker.
 * Needs: from @ispa-tech/element-css: picker.css, picker-panel.css, picker-time.css, picker-option.css,
 * time-range-picker.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/time-range-picker
 */
import { awaitsOtherEnd, bemClasses, formatDate, parseDate, pickerRecipe, secondOfDay as seconds, timeRangePickerRecipe } from '@ispa-tech/element-core'
import { forwardRef, useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type Ref } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { useField, useForwarded } from '../field'
import { PickerShell, setsWidth } from '../pickers/picker-shell'
import { TimePanel } from '../pickers/time-panel'

type OwnProps = 'value' | 'defaultValue' | 'onChange' | 'size' | 'type' | 'disabled' | 'readOnly' | 'placeholder' | 'onFocus' | 'onBlur' | 'className' | 'style'

/** `className` and `style` go to the root; every other attribute goes to the first input. */
export interface ITimeRangePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, OwnProps> {
  /** Only the time of day of the two dates counts. */
  value?: [Date | null, Date | null] | null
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
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  className?: string
  style?: CSSProperties
}

type End = 0 | 1
type Pair = [Date | null, Date | null]
const ENDS = [0, 1] as const
const valid = (date: Date | null | undefined): Date | null => (date && !Number.isNaN(date.getTime()) ? new Date(date) : null)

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

export const ITimeRangePicker = forwardRef(function ITimeRangePicker({
  value, onChange, format = 'HH:mm:ss', use12Hours = false, hourStep = 1, minuteStep = 1, secondStep = 1, allowClear = true, placeholder, separator, allowOvernight = false, autoSwap, disabled = false,
  readOnly = false, size, status, locale = 'en-US', onOpenChange, onOk, onFocus, onBlur, className, style, onClick, onKeyDown, ...rest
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

  const [isOpen, openNow, setIsOpen] = useLive(false)
  const [active, activeNow, setActive] = useLive<End>(0)
  const [pending, pendingNow, setPending] = useLive<Pair>([null, null])
  // One end typed while the other is still missing: it stays in its field, with no value yet, until the other end is known.
  const committedKey = `${committed[0]?.getTime()}|${committed[1]?.getTime()}`
  const [, typedNow, setTyped] = useLive<{ key: string; pair: Pair } | null>(null)
  // Typed text that was not read yet; it goes when the fields would show something else.
  const [, editNow, setEdit] = useLive<{ key: string; texts: [string, string] } | null>(null)
  const [focusRequest, setFocusRequest] = useState(0)

  // The fields show the pair being chosen while the panel is open, and the value (or the half that was typed) otherwise.
  const valueNow = (): Pair => (typedNow.current?.key === committedKey ? typedNow.current.pair : committed)
  const shownNow = (): Pair => (openNow.current ? pendingNow.current : valueNow())
  const keyOf = (pair: Pair) => `${pair[0]?.getTime()}|${pair[1]?.getTime()}|${format}|${locale}`
  const textsNow = (): [string, string] => {
    const pair = shownNow()
    return editNow.current?.key === keyOf(pair) ? editNow.current.texts : [show(pair[0]), show(pair[1])]
  }
  const texts = textsNow()
  const reversed = ([from, to]: Pair) => !!from && !!to && seconds(from) > seconds(to)
  /** An end before the start that the page does not want: it stays as entered and is not a value. */
  const refused = (pair: Pair) => !allowOvernight && autoSwap === false && reversed(pair)
  const [swapped, setSwapped] = useState(false)
  // It is said of the pair in the fields: without a value there is none, also when the page took the value away.
  const hasPair = committed[0] !== null && committed[1] !== null
  useEffect(() => {
    if (!hasPair) setSwapped(false)
  }, [hasPair])

  function setOpen(next: boolean, which: End = activeNow.current) {
    if (next && (allOff || readOnly)) return
    if (next) setActive(which)
    if (next === openNow.current) return
    if (next) {
      setPending([...valueNow()])
      setFocusRequest(0)
      setSwapped(false)
    }
    setIsOpen(next)
    onOpenChange?.(next)
  }
  const close = () => {
    setOpen(false)
    inputs.current[activeNow.current]?.focus()
  }

  function commit(pair: [Date, Date] | null) {
    if (pair && refused(pair)) {
      setEdit(null)
      setTyped({ key: committedKey, pair })
      setPending(pair)
      return null
    }
    setTyped(null)
    setEdit(null)
    if (!pair) {
      setSwapped(false)
      setPending([null, null])
      onChange?.(null)
      return null
    }
    const swap = !allowOvernight && reversed(pair)
    setSwapped(swap)
    const sorted: [Date, Date] = swap ? [pair[1], pair[0]] : pair
    setPending(sorted)
    onChange?.(sorted)
    return sorted
  }
  function changeTime(date: Date) {
    const next: Pair = [...pendingNow.current]
    next[activeNow.current] = date
    setPending(next)
  }
  // OK on the start moves to the end; OK on the end commits the pair.
  function confirm() {
    if (!pendingNow.current[activeNow.current]) return
    if (activeNow.current === 0) {
      setActive(1)
      // By keyboard the focus goes to the columns of the end (OK is off until a time is chosen in them).
      if (document.activeElement?.closest('.ispa-picker-panel')) setFocusRequest((n) => n + 1)
      return
    }
    const [start, end] = pendingNow.current
    if (!start || !end || refused([start, end])) return
    const sorted = commit([start, end])!
    onOk?.(sorted)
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
    const date = raw ? parseDate(raw, format, committed[end] ?? undefined, locale) : null
    const next: Pair = [...shownNow()]
    setEdit(null)
    if (!date) return
    next[end] = date
    if (next[0] && next[1] && (allowOvernight || !awaitsOtherEnd(next, committed, end, seconds))) commit([next[0], next[1]])
    else {
      setSwapped(false)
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
  const look = bemClasses(timeRangePickerRecipe).parts
  const inputClass = bemClasses(pickerRecipe).parts.input
  const now = shownNow()
  const error = refused(now) ? t('ispa.timepicker.end_before_start', 'The end is before the start') : ''
  // The line after the end and the reason are there from the start, empty, so that a screen reader hears them change.
  const says = allowOvernight || autoSwap === true
  const hint = allowOvernight ? (reversed(now) ? t('ispa.timepicker.next_day', 'Next day') : '') : swapped ? t('ispa.timepicker.swapped', 'Swapped') : ''
  const ids = { hint: `${panelId}-hint`, error: `${panelId}-error` }
  const endAria = {
    'aria-describedby': [second['aria-describedby'], hint && says && ids.hint, error && ids.error].filter(Boolean).join(' ') || undefined,
    ...(error && { 'aria-invalid': true as const }),
  }
  const names = [placeholder?.[0] || t('ispa.timepicker.start', 'Start time'), placeholder?.[1] || t('ispa.timepicker.end', 'End time')] as const

  return (
    <PickerShell
      open={open}
      size={size}
      status={error ? 'error' : field.status}
      noted={error !== ''}
      note={autoSwap === false && (
        <span id={ids.error} className={error ? look.error : undefined} aria-live="polite" data-part="error">
          {error}
        </span>
      )}
      disabled={allOff}
      extraClass={bemClasses(timeRangePickerRecipe, { sized: !setsWidth(className) }).root}
      className={className}
      style={style}
      icon="clock"
      canClear={allowClear && (committed[0] !== null || committed[1] !== null) && !allOff && !readOnly}
      clearLabel={t('ispa.timepicker.clear', 'Clear')}
      panelId={panelId}
      panelLabel={t('ispa.timepicker.panel', 'Time')}
      onClose={() => {
        dismiss()
        // A press outside while the focus is in the panel: no field will blur.
        if (!inputs.current.includes(document.activeElement as HTMLInputElement | null)) commitTyped()
      }}
      onEscape={() => {
        setTyped(null)
        setEdit(null)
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
          {...(end === 0 ? { ...rest, ...field.aria } : { ...second, ...endAria })}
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
      {says && (
        <span id={ids.hint} className={hint ? look.hint : undefined} aria-live="polite" data-part="hint">
          {hint}
        </span>
      )}
    </PickerShell>
  )
})
