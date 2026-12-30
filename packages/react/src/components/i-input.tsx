'use client'

/*
 * What it does: Single-line text field with an optional clear button, character count, password toggle, search button, and text attached before or after it.
 * Needs: @ispa-tech/element-css/input.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/input
 */
import { bemClasses, CLOSE_ICON, inputRecipe, isImeKey } from '@ispa-tech/element-core'
import { forwardRef, useState, type ChangeEvent, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { countText, useField, useFieldText, useForwarded } from '../field'
import { setsWidth } from '../pickers/picker-shell'

/** A native input with a look: `className` and `style` go to the root, `ref` and every other attribute to the input. */
export interface IInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix' | 'className' | 'style'> {
  /** `xs`, `sm`, `base`, `md` or `lg`. */
  size?: string
  /** `error` or `warning`. */
  status?: string
  /** Inside the field, before and after the text. */
  prefix?: ReactNode
  suffix?: ReactNode
  /** Attached outside the field. */
  addonBefore?: ReactNode
  addonAfter?: ReactNode
  /** A button that empties the field. It sends the input's own event, so `onChange` fires. */
  allowClear?: boolean
  showCount?: boolean
  /** With `type="password"`: false leaves the show and hide button out. */
  visibilityToggle?: boolean
  /** Enter, the search button or the clear button of a `type="search"` field. */
  onSearch?: (value: string) => void
  onPressEnter?: (event: KeyboardEvent<HTMLInputElement>) => void
  className?: string
  style?: CSSProperties
}

const keepFocus = (event: MouseEvent) => event.preventDefault()

export const IInput = forwardRef(function IInput(
  {
    type = 'text', size, status, prefix, suffix, addonBefore, addonAfter, allowClear, showCount, visibilityToggle = true, onSearch, onPressEnter,
    onChange, onKeyDown, value, defaultValue, disabled, readOnly, maxLength, placeholder, className, style, ...rest
  }: IInputProps,
  ref: Ref<HTMLInputElement>,
) {
  const { t } = useIspaConfig()
  const field = useField({ ...rest, status })
  const [input, setInput] = useForwarded(ref)
  const [text, setText] = useFieldText(input, value, defaultValue)
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  // A search field is a text field with a button: the native type adds a clear button of its own.
  const search = type === 'search'
  const before = Boolean(addonBefore)
  const after = Boolean(addonAfter) || search
  const { root, parts } = bemClasses(inputRecipe, {
    size,
    tone: disabled ? 'default' : field.status,
    full: !setsWidth(className),
    'joined-start': before,
    'joined-end': after,
  })

  function clear() {
    const el = input.current!
    // The native setter and the input's own event: React then calls `onChange` as for a keystroke.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, '')
    el.dispatchEvent(new Event('input', { bubbles: true }))
    if (search) onSearch?.('')
    el.focus()
  }
  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const el = input.current!
    const { selectionStart: start, selectionEnd: end } = el
    const kept = document.activeElement === event.currentTarget
    // Written at once, so that the caret can be put back: a change of type drops it in some browsers.
    el.type = visible ? 'password' : 'text'
    setVisible(!visible)
    if (kept) return
    el.focus()
    if (start !== null) el.setSelectionRange(start, end)
  }

  return (
    <span className={cx(root, className)} style={style} data-size={size ?? 'base'}>
      {before && (
        <span className={parts['addon-before']} data-part="addon-before">
          {addonBefore}
        </span>
      )}
      <span className={parts.field} data-part="field">
        {prefix && (
          <span className={parts.prefix} data-part="prefix">
            {prefix}
          </span>
        )}
        <input
          {...rest}
          {...field.aria}
          ref={setInput}
          type={password ? (visible ? 'text' : 'password') : search ? 'text' : type}
          className={parts.input}
          value={value === null ? '' : value}
          defaultValue={defaultValue}
          disabled={disabled}
          readOnly={readOnly}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            setText(event.target.value)
            onChange?.(event)
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event)
            if (event.key !== 'Enter' || isImeKey(event.nativeEvent)) return
            onPressEnter?.(event)
            if (search) onSearch?.(event.currentTarget.value)
          }}
        />
        {/* Not a tab stop: Tab goes from field to field, and the keyboard clears with select-all and delete. */}
        {allowClear && text !== '' && !disabled && !readOnly && (
          <button type="button" tabIndex={-1} className={parts.clear} aria-label={t('ispa.input.clear', 'Clear')} data-part="clear" onMouseDown={keepFocus} onClick={clear}>
            <svg className={parts['clear-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d={CLOSE_ICON} />
            </svg>
          </button>
        )}
        {showCount && (
          <span className={parts.count} data-part="count">
            {countText(text, maxLength)}
          </span>
        )}
        {suffix && (
          <span className={parts.suffix} data-part="suffix">
            {suffix}
          </span>
        )}
        {password && visibilityToggle && (
          <button
            type="button"
            className={parts.visibility}
            disabled={disabled}
            aria-label={t('ispa.input.show_password', 'Show password')}
            aria-pressed={visible}
            data-part="visibility"
            onMouseDown={keepFocus}
            onClick={toggle}
          >
            <svg className={parts['visibility-icon']} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" />
              <circle cx="10" cy="10" r="2.25" />
              {!visible && <path d="M3.5 3.5l13 13" />}
            </svg>
          </button>
        )}
      </span>
      {addonAfter ? (
        <span className={parts['addon-after']} data-part="addon-after">
          {addonAfter}
        </span>
      ) : (
        search && (
          <button
            type="button"
            tabIndex={-1}
            className={parts.search}
            disabled={disabled}
            aria-label={t('ispa.input.search', 'Search')}
            data-part="search"
            onMouseDown={keepFocus}
            onClick={() => onSearch?.(input.current!.value)}
          >
            <svg className={parts['search-icon']} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
              <circle cx="9" cy="9" r="5.25" />
              <path d="M13 13l4 4" />
            </svg>
          </button>
        )
      )}
    </span>
  )
})
