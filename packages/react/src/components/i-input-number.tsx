'use client'

/*
 * What it does: Number field with limits, a step, fixed decimals, and a formatter for units or grouping.
 * Needs: @ispa-tech/element-css/input-number.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/input-number
 */
import { bemClasses, inputNumberRecipe, parseNumberText, plainNumber, settledNumber, stepNumber, toNumberValue, typedNumber, isImeKey } from '@ispa-tech/element-core'
import { useRef, useState, type CSSProperties, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { useField, useRestored } from '../field'
import { useHeldSubmit } from '../held-submit'
import { setsWidth } from '../pickers/picker-shell'

type OwnProps = 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step' | 'size' | 'type' | 'className' | 'style'

/** `className` and `style` go to the root; every other attribute goes to the input. */
export interface IInputNumberProps extends Omit<InputHTMLAttributes<HTMLInputElement>, OwnProps> {
  value?: number | null
  /** Every text that is a number in range is reported at once; the rest is settled when the field is left. */
  onChange?: (value: number | null) => void
  min?: number
  max?: number
  step?: number | string
  /** Number of decimals kept. Without it, the decimals of `step` bound a stepped value and typed text is kept as typed. */
  precision?: number | null
  /** Text shown for a value while the field does not have the focus, for example with a unit or grouping. */
  formatter?: (value: string, info: { userTyping: boolean; input: string }) => string
  /** Turns the shown text back into a number-like string. Needed with a `formatter` that adds characters. */
  parser?: (text: string) => number | string
  /** `xs`, `sm`, `base`, `md` or `lg`. */
  size?: string
  /** The up and down buttons. */
  controls?: boolean
  /** Arrow keys step the value. */
  keyboard?: boolean
  /** `stepper` is a row of a minus button, the field and a plus button. */
  look?: 'default' | 'stepper'
  addonBefore?: ReactNode
  addonAfter?: ReactNode
  /** `error` or `warning`. */
  status?: string
  onPressEnter?: (event: KeyboardEvent<HTMLInputElement>) => void
  onStep?: (value: number, info: { offset: number; type: 'up' | 'down' }) => void
  className?: string
  style?: CSSProperties
}

export function IInputNumber({
  value = null, onChange, min = -Infinity, max = Infinity, step = 1, precision = null, formatter, parser, size, controls = true, keyboard = true,
  look = 'default', addonBefore, addonAfter, status, disabled = false, readOnly = false, placeholder, onPressEnter, onStep, onFocus, onBlur,
  onKeyDown, className, style, ...rest
}: IInputNumberProps) {
  const { t } = useIspaConfig()
  const item = useField({ ...rest, status })
  const limits = { min, max, precision }
  const plain = (n: number | null) => (n === null ? '' : plainNumber(n, precision))
  const display = (n: number | null) => (n === null || !formatter ? plain(n) : formatter(plain(n), { userTyping: false, input: plain(n) }))

  // `draft` is the text while the person has the field; without it the value shows.
  const [field, setField] = useState(() => ({ seen: value, current: toNumberValue(value), focused: false, draft: null as string | null }))
  if (!Object.is(field.seen, value)) {
    const next = toNumberValue(value)
    let { draft } = field
    // A reset from the page replaces the typed text, unless the text already says the new value.
    if (next !== field.current && field.focused && parseNumberText(draft ?? '', parser) !== next) draft = formatter && parser ? display(next) : plain(next)
    else if (next !== field.current && !field.focused) draft = null
    setField({ ...field, seen: value, current: next, draft })
  }
  const { current, focused } = field
  const text = field.draft ?? display(current)

  function update(next: number | null, patch: Partial<typeof field> = {}) {
    setField((now) => ({ ...now, ...patch, current: next }))
    if (next !== current) onChange?.(next)
  }
  /** Leaving the field, or Enter: clamp and round. An unreadable text goes back. */
  function settle(stays: boolean) {
    const next = settledNumber(text, current, limits, parser)
    update(next, { focused: stays, draft: stays && !formatter ? plain(next) : null })
  }
  // A form that is submitted while the person is still in the field settles it first, so what is sent is what is shown. No text is refused here.
  const root = useRef<HTMLSpanElement>(null)
  // A browser that opens the page again may put its own text into the field. One that the person is in already stays as it is.
  useRestored(root, () => {
    const input = root.current?.querySelector('input')
    if (input && !focused && input !== document.activeElement && input.value !== text) input.value = text
  })
  const given = useRef<{ over: typeof value } | null>(null)
  useHeldSubmit(() => [root.current?.querySelector('input') ?? null], {
    off: disabled || readOnly,
    message: () => '',
    typing: () => {
      const next = settledNumber(text, current, limits, parser)
      return focused && (next !== current || (formatter ? parseNumberText(text, parser) !== next : text !== plain(next)))
    },
    settle: () => {
      given.current = onChange && settledNumber(text, current, limits, parser) !== current ? { over: value } : null
      settle(true)
    },
    unanswered: () => given.current !== null && Object.is(given.current.over, value),
    focus: () => false,
    report: () => {},
  })
  function stepBy(direction: 1 | -1, factor = 1) {
    if (disabled || readOnly) return
    const { value: next, offset } = stepNumber(current, direction, step, factor, limits)
    update(next, { draft: !focused ? null : formatter && parser ? display(next) : plain(next) })
    onStep?.(next, { offset, type: direction === 1 ? 'up' : 'down' })
  }
  function focus(event: FocusEvent<HTMLInputElement>) {
    // Edit the plain number when there is no parser: a formatted text is awkward to type into.
    const draft = formatter && !parser ? plain(current) : text
    setField((now) => ({ ...now, focused: true, draft }))
    onFocus?.(event)
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event)
    if (event.key === 'Enter' && !isImeKey(event.nativeEvent)) {
      settle(focused)
      onPressEnter?.(event)
      return
    }
    if (!keyboard || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
    event.preventDefault()
    stepBy(event.key === 'ArrowUp' ? 1 : -1, event.shiftKey ? 10 : 1)
  }

  const stepper = look === 'stepper'
  const sized = !setsWidth(className)
  const before = Boolean(addonBefore)
  const after = Boolean(addonAfter)
  const { root: rootClass, parts } = bemClasses(inputNumberRecipe, {
    size,
    tone: disabled ? 'disabled' : item.status,
    look,
    sized: sized && !stepper,
    'sized-stepper': sized && stepper,
    'joined-before': before,
    'joined-after': after,
  })
  const editable = !disabled && !readOnly
  const atMin = current !== null && current <= min
  const atMax = current !== null && current >= max
  const names = { down: t('ispa.input-number.decrease', 'Decrease'), up: t('ispa.input-number.increase', 'Increase') }
  // The buttons are for the pointer: the keyboard steps with the arrow keys, so they are not tab stops.
  const button = (direction: 1 | -1, className: string | undefined, icon: ReactNode) => (
    <button
      type="button"
      tabIndex={-1}
      className={className}
      disabled={(!editable && stepper) || (direction === 1 ? atMax : atMin)}
      aria-label={direction === 1 ? names.up : names.down}
      data-part={direction === 1 ? 'up' : 'down'}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => stepBy(direction)}
    >
      {icon}
    </button>
  )
  const side = (direction: 1 | -1) =>
    button(
      direction,
      direction === 1 ? parts.increase : parts.decrease,
      <svg className={parts['step-icon']} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d={direction === 1 ? 'M4 10h12M10 4v12' : 'M4 10h12'} />
      </svg>,
    )
  const small = (direction: 1 | -1) =>
    button(
      direction,
      cx(parts.control, direction === -1 && parts['control-down']),
      <svg className={parts['control-icon']} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={direction === 1 ? 'M4 13l6-6 6 6' : 'M4 7l6 6 6-6'} />
      </svg>,
    )

  return (
    <span ref={root} className={cx(rootClass, className)} style={style} data-size={Object.hasOwn(inputNumberRecipe.variants.size!, size ?? '') ? size : 'base'} data-look={look}>
      {before && (
        <span className={parts['addon-before']} data-part="addon-before">
          {addonBefore}
        </span>
      )}
      <span className={parts.field} data-part="field" data-focus-ring="">
        {stepper && controls && side(-1)}
        <input
          inputMode={stepper && precision === 0 ? 'numeric' : 'decimal'}
          autoComplete="off"
          aria-valuenow={current ?? undefined}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          {...rest}
          {...item.aria}
          type="text"
          role="spinbutton"
          className={parts.input}
          value={text}
          placeholder={placeholder || undefined}
          disabled={disabled}
          readOnly={readOnly}
          onChange={(event) => {
            const typed = event.target.value
            const next = typedNumber(typed, limits, parser)
            update(next === undefined ? current : next, { draft: typed })
          }}
          onKeyDown={keyDown}
          onFocus={focus}
          onBlur={(event) => {
            settle(false)
            onBlur?.(event)
          }}
        />
        {stepper && controls && side(1)}
        {!stepper && controls && editable && (
          <span className={parts.controls} data-part="controls">
            {small(1)}
            {small(-1)}
          </span>
        )}
      </span>
      {after && (
        <span className={parts['addon-after']} data-part="addon-after">
          {addonAfter}
        </span>
      )}
    </span>
  )
}
