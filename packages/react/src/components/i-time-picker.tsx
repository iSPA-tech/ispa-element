'use client'

/*
 * What it does: Field that chooses a time of day with hour, minute and second columns, a 12 or 24 hour clock and steps.
 * Needs: from @ispa-tech/element-css: picker.css, picker-panel.css, picker-time.css, picker-option.css, time-picker.css,
 * and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/time-picker
 */
import { bemClasses, formatDate, parseDate, pickerRecipe, timePickerRecipe } from '@ispa-tech/element-core'
import { forwardRef, useId, useRef, useState, type CSSProperties, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type Ref } from 'react'
import { useIspaConfig } from '../config'
import { useField, useForwarded } from '../field'
import { PickerShell, setsWidth } from '../pickers/picker-shell'
import { TimePanel } from '../pickers/time-panel'

type OwnProps = 'value' | 'defaultValue' | 'onChange' | 'size' | 'type' | 'disabled' | 'readOnly' | 'placeholder' | 'onFocus' | 'onBlur' | 'className' | 'style'

/** `className` and `style` go to the root; every other attribute goes to the input. */
export interface ITimePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, OwnProps> {
  value?: Date | null
  onChange?: (value: Date | null) => void
  format?: string
  use12Hours?: boolean
  hourStep?: number
  minuteStep?: number
  secondStep?: number
  allowClear?: boolean
  placeholder?: string
  disabled?: boolean
  /** The value shows and takes the focus, but cannot be changed: the panel does not open. */
  readOnly?: boolean
  size?: string
  /** `error` or `warning`. */
  status?: string
  locale?: string
  onOpenChange?: (open: boolean) => void
  /** The time was confirmed with OK. */
  onOk?: (value: Date) => void
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  className?: string
  style?: CSSProperties
}

const valid = (date: Date | null | undefined): Date | null => (date && !Number.isNaN(date.getTime()) ? new Date(date) : null)

export const ITimePicker = forwardRef(function ITimePicker({
  value, onChange, format = 'HH:mm:ss', use12Hours = false, hourStep = 1, minuteStep = 1, secondStep = 1, allowClear = true, placeholder, disabled = false,
  readOnly = false, size, status, locale = 'en-US', onOpenChange, onOk, onFocus, onBlur, className, style, onClick, onKeyDown, ...rest
}: ITimePickerProps, ref: Ref<HTMLInputElement>) {
  const { t } = useIspaConfig()
  const panelId = useId()
  const field = useField({ ...rest, status })
  const [input, setInput] = useForwarded(ref)
  const committed = valid(value)
  const show = (date: Date | null) => (date ? formatDate(date, format, locale) : '')
  const shown = show(committed)

  const [isOpen, setIsOpen] = useState(false)
  // Handlers that run one after another must see that it was just closed, before the next render.
  const openNow = useRef(false)
  const [draft, setDraft] = useState<Date | null>(null)
  const [focusRequest, setFocusRequest] = useState(0)

  // The typed text stays until the value, the format or the locale changes.
  const key = `${committed?.getTime()}|${format}|${locale}`
  const [typed, setTyped] = useState({ key, text: shown })
  if (typed.key !== key) setTyped({ key, text: shown })
  const text = typed.key === key ? typed.text : shown
  const setText = (next: string) => setTyped({ key, text: next })

  function setOpen(next: boolean) {
    if (next === openNow.current || (next && (disabled || readOnly))) return
    openNow.current = next
    setIsOpen(next)
    if (next) {
      setDraft(committed)
      setFocusRequest(0)
    }
    onOpenChange?.(next)
  }
  const close = () => {
    setOpen(false)
    input.current?.focus()
  }
  // Escape drops the typed text, so that leaving the field afterwards does not read it. The draft starts over at the next opening.
  const escape = () => {
    setText(shown)
    close()
  }
  function commit(date: Date | null) {
    setDraft(date) // text read while the panel is open: OK must not bring the old draft back
    onChange?.(date)
  }
  function confirm() {
    if (!draft) return
    commit(draft)
    onOk?.(draft)
    close()
  }

  // Typing: Enter and leaving the field read the text; anything that does not fit goes back to the value.
  function readText() {
    const raw = text.trim()
    // Emptied text clears the value; without allowClear it goes back.
    if (raw === '' && allowClear) return commit(null)
    const date = raw === '' ? null : parseDate(raw, format, committed ?? undefined, locale)
    if (date && date.getTime() !== committed?.getTime()) commit(date)
    // A value that the page does not change leaves the text as typed, so the value shows again.
    setText(shown)
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event)
    if (disabled || event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' && !event.altKey) {
      event.preventDefault()
      setOpen(true)
      setFocusRequest((n) => n + 1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (!readOnly && text.trim() !== shown) readText()
      else setOpen(!openNow.current)
    }
  }
  function blur(event: FocusEvent<HTMLInputElement>) {
    if ((event.relatedTarget as HTMLElement | null)?.closest('.ispa-picker-panel')) return
    if (!openNow.current && !readOnly && text.trim() !== shown) readText()
    onBlur?.(event)
  }

  const look = bemClasses(timePickerRecipe).parts
  return (
    <PickerShell
      open={isOpen && !disabled && !readOnly}
      size={size}
      status={field.status}
      disabled={disabled}
      extraClass={bemClasses(timePickerRecipe, { sized: !setsWidth(className) }).root}
      className={className}
      style={style}
      icon="clock"
      canClear={allowClear && committed !== null && !disabled && !readOnly}
      clearLabel={t('ispa.timepicker.clear', 'Clear')}
      panelId={panelId}
      panelLabel={t('ispa.timepicker.panel', 'Time')}
      onClose={() => setOpen(false)}
      onEscape={escape}
      onLeave={close}
      onClear={() => {
        commit(null)
        setOpen(false)
      }}
      panel={
        <div className={look.body}>
          <TimePanel
            value={draft}
            format={format}
            use12Hours={use12Hours}
            hourStep={hourStep}
            minuteStep={minuteStep}
            secondStep={secondStep}
            focusRequest={focusRequest}
            onChange={setDraft}
          />
          <div className={look.footer} data-part="footer">
            <button type="button" className={look.now} data-part="now" onClick={() => setDraft(new Date())}>
              {t('ispa.timepicker.now', 'Now')}
            </button>
            <button type="button" className={look.ok} disabled={!draft} data-part="ok" onClick={confirm}>
              {t('ispa.datepicker.ok', 'OK')}
            </button>
          </div>
        </div>
      }
    >
      <input
        {...rest}
        {...field.aria}
        ref={setInput}
        className={bemClasses(pickerRecipe).parts.input}
        value={text}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={panelId}
        placeholder={placeholder || t('ispa.timepicker.placeholder', 'Select time')}
        disabled={disabled}
        readOnly={readOnly}
        data-part="input"
        onChange={(event) => setText(event.target.value)}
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
