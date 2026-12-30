'use client'

/*
 * What it does: Multi-line text field that can grow with its text and show a character count.
 * Needs: @ispa-tech/element-css/textarea.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/textarea
 */
import { bemClasses, textareaRecipe, isImeKey } from '@ispa-tech/element-core'
import { forwardRef, type CSSProperties, type KeyboardEvent, type Ref, type TextareaHTMLAttributes } from 'react'
import { cx } from '../cx'
import { countText, useBrowserLayoutEffect, useField, useFieldText, useForwarded } from '../field'

/** A native textarea with a look: `className` and `style` go to the root, `ref` and every other attribute to the textarea. */
export interface ITextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className' | 'style'> {
  /** Grow with the text: `true`, or bounds in rows. */
  autoSize?: boolean | { minRows?: number; maxRows?: number }
  showCount?: boolean
  /** `error` or `warning`. */
  status?: string
  onPressEnter?: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  className?: string
  style?: CSSProperties
}

export const ITextarea = forwardRef(function ITextarea(
  { autoSize, showCount, status, onPressEnter, onChange, onKeyDown, value, defaultValue, rows = 2, maxLength, disabled, className, style, ...rest }: ITextareaProps,
  ref: Ref<HTMLTextAreaElement>,
) {
  const field = useField({ ...rest, status })
  const [area, setArea] = useForwarded(ref)
  const [text, setText] = useFieldText(area, value, defaultValue)
  const { minRows, maxRows } = typeof autoSize === 'object' ? autoSize : {}
  const { root, parts } = bemClasses(textareaRecipe, { tone: disabled ? 'default' : field.status, height: autoSize ? 'grow' : 'drag' })

  // Measured here too, for the browsers without `field-sizing` and for the bounds in rows.
  useBrowserLayoutEffect(() => {
    const el = area.current
    if (!el || !autoSize) return
    const look = getComputedStyle(el)
    const line = parseFloat(look.lineHeight) || 20
    const box = (parseFloat(look.paddingTop) || 0) + (parseFloat(look.paddingBottom) || 0)
    el.style.height = 'auto'
    const max = maxRows ? maxRows * line + box : Infinity
    const next = Math.max(el.scrollHeight, minRows ? minRows * line + box : 0)
    el.style.height = `${Math.min(next, max)}px`
    // No scrollbar flashes while the field can still grow.
    el.style.overflowY = next > max ? 'auto' : 'hidden'
    return () => {
      el.style.height = el.style.overflowY = ''
    }
  }, [text, Boolean(autoSize), minRows, maxRows])

  return (
    <span className={cx(root, className)} style={style}>
      <span className={parts.field} data-part="field">
        <textarea
          {...rest}
          {...field.aria}
          ref={setArea}
          className={parts.input}
          rows={autoSize ? (minRows ?? 1) : rows}
          value={value === null ? '' : value}
          defaultValue={defaultValue}
          disabled={disabled}
          maxLength={maxLength}
          onChange={(event) => {
            setText(event.target.value)
            onChange?.(event)
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event)
            if (event.key === 'Enter' && !isImeKey(event.nativeEvent)) onPressEnter?.(event)
          }}
        />
      </span>
      {showCount && (
        <span className={parts.count} data-part="count">
          {countText(text, maxLength)}
        </span>
      )}
    </span>
  )
})
