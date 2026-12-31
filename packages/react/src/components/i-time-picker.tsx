'use client'

/*
 * What it does: Field that chooses a time of day with hour, minute and second columns, a 12 or 24 hour clock and steps.
 * Needs: from @ispa-tech/element-css: picker.css, picker-panel.css, picker-time.css, picker-option.css, time-picker.css,
 * and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/time-picker
 */
import { bemClasses, formatDate, pickerRecipe, readPickerText, timePickerRecipe, isImeKey } from '@ispa-tech/element-core'
import { forwardRef, useId, useState, type CSSProperties, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type Ref } from 'react'
import { useIspaConfig } from '../config'
import { useField, useForwarded } from '../field'
import { PickerShell } from '../pickers/picker-shell'
import { setsWidth } from '../sets-width'
import { TimePanel } from '../pickers/time-panel'
import { usePickerDraft } from '../pickers/use-picker-draft'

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
  /** Why the typed text or the choice was not taken, as the field says it, and an empty string when that ends. For a page that sends without a form. */
  onTextError?: (message: string) => void
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  className?: string
  style?: CSSProperties
}

const valid = (date: Date | null | undefined): Date | null => (date && !Number.isNaN(date.getTime()) ? new Date(date) : null)

export const ITimePicker = forwardRef(function ITimePicker({
  value, onChange, format = 'HH:mm:ss', use12Hours = false, hourStep = 1, minuteStep = 1, secondStep = 1, allowClear = true, placeholder, disabled = false,
  readOnly = false, size, status, locale = 'en-US', onOpenChange, onOk, onTextError, onFocus, onBlur, className, style, onClick, onKeyDown, ...rest
}: ITimePickerProps, ref: Ref<HTMLInputElement>) {
  const { t } = useIspaConfig()
  const panelId = useId()
  const field = useField({ ...rest, status })
  const [input, setInput] = useForwarded(ref)
  const committed = valid(value)
  const show = (date: Date | null) => (date ? formatDate(date, format, locale) : '')

  const draft = usePickerDraft({
    count: 1,
    inputs: () => [input.current],
    off: disabled || readOnly,
    onTextError,
    errorId: `${panelId}-error`,
    value: () => [committed, null],
    show,
    read: (raw) => readPickerText(raw, { format, kind: 'timepicker', current: committed, locale, text: t }),
    allowClear: () => allowClear,
    commit: ([date]) => onChange?.(date),
  })
  const { isOpen, openNow } = draft
  // What the open panel works on. OK confirms it.
  const [pending] = draft.pending()
  const [focusRequest, setFocusRequest] = useState(0)

  function setOpen(next: boolean) {
    if ((next && (disabled || readOnly)) || !draft.setOpen(next)) return
    if (next) {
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
  function confirm() {
    const [date] = draft.confirm() ?? []
    if (!date) return
    onOk?.(date)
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

  const look = bemClasses(timePickerRecipe).parts
  return (
    <PickerShell
      open={isOpen && !disabled && !readOnly}
      size={size}
      status={draft.invalid ? 'error' : field.status}
      {...draft.shell}
      disabled={disabled}
      extraClass={bemClasses(timePickerRecipe, { sized: !setsWidth(className) }).root}
      className={className}
      style={style}
      icon="clock"
      canClear={allowClear && committed !== null && !disabled && !readOnly}
      clearLabel={t('ispa.timepicker.clear', 'Clear')}
      panelId={panelId}
      panelLabel={t('ispa.timepicker.panel', 'Time')}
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
          <TimePanel
            value={pending}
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
            <button type="button" className={look.ok} disabled={!pending} data-part="ok" onClick={confirm}>
              {t('ispa.datepicker.ok', 'OK')}
            </button>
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
        placeholder={placeholder || t('ispa.timepicker.placeholder', 'Select time')}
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
