'use client'

/*
 * What it does: Row of stars that shows a score, or lets a person give one, in whole or half steps.
 * Needs: @ispa-tech/element-css/rate.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/rate
 */
import { bemClasses, rateRecipe } from '@ispa-tech/element-core'
import { useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { useGroupField } from '../field'

export interface IRateProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onChange'> {
  value?: number
  onChange?: (value: number) => void
  /** The score under the pointer, and undefined when it leaves. */
  onHoverChange?: (value: number | undefined) => void
  count?: number
  allowHalf?: boolean
  /** The same score again clears it. */
  allowClear?: boolean
  /** Shows the score as an image with a name. */
  disabled?: boolean
  /** A form sends the score under this name. */
  name?: string
}

const STAR = 'M10 1.5l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.9 4.7 17.9l1.2-6L1.4 7.8l6-.7z'

export function IRate({ value = 0, onChange, onHoverChange, count = 5, allowHalf = false, allowClear = true, disabled = false, name, tabIndex = 0, className, onKeyDown, onMouseLeave, ...rest }: IRateProps) {
  const { t } = useIspaConfig()
  const field = useGroupField(rest)
  // The pointer previews the score under it; leaving puts the real score back.
  const [hover, setHover] = useState<number>()
  const shown = hover ?? value
  const label = t('ispa.rate.value', '{value} of {count} stars').replace('{value}', String(value)).replace('{count}', String(count))
  const look = bemClasses(rateRecipe, { fill: false })

  function set(score: number) {
    setHover(undefined)
    onChange?.(allowClear && score === value ? 0 : score)
  }
  function preview(score: number | undefined) {
    if (disabled || hover === score) return
    setHover(score)
    onHoverChange?.(score)
  }
  function keyDown(event: KeyboardEvent<HTMLSpanElement>) {
    onKeyDown?.(event)
    if (disabled) return
    const step = allowHalf ? 0.5 : 1
    let next: number | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.floor(value / step) * step + step
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.ceil(value / step) * step - step
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = count
    if (next === null) return
    event.preventDefault()
    next = Math.min(count, Math.max(0, next))
    if (next !== value) onChange?.(next)
  }

  return (
    <span
      {...(disabled
        ? { role: 'img', 'aria-label': label }
        : { role: 'slider', tabIndex, 'aria-valuemin': 0, 'aria-valuemax': count, 'aria-valuenow': value, 'aria-valuetext': label, 'aria-invalid': field.invalid })}
      {...rest}
      {...field.aria}
      // A disabled rate is an image named by its score.
      aria-labelledby={disabled ? rest['aria-labelledby'] : field.aria['aria-labelledby']}
      className={cx(look.root, className)}
      onKeyDown={keyDown}
      onMouseLeave={(event) => {
        onMouseLeave?.(event)
        preview(undefined)
      }}
    >
      {Array.from({ length: Math.max(0, count) }, (_, i) => {
        const n = i + 1
        const fill = shown >= n ? 'full' : allowHalf && shown >= n - 0.5 ? 'half' : 'none'
        const { parts } = bemClasses(rateRecipe, { fill: fill === 'half' ? 'half-star' : fill, live: !disabled })
        const pick = (score: number) => (event: MouseEvent) => {
          event.stopPropagation()
          set(score)
        }
        return (
          <span
            key={n}
            className={parts.star}
            data-star={n}
            data-fill={fill}
            onMouseEnter={allowHalf ? undefined : () => preview(n)}
            onClick={disabled || allowHalf ? undefined : () => set(n)}
          >
            <svg className={look.parts.back} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d={STAR} />
            </svg>
            <span className={parts.fill} aria-hidden="true">
              <svg className={look.parts.front} viewBox="0 0 20 20" fill="currentColor">
                <path d={STAR} />
              </svg>
            </span>
            {allowHalf && !disabled && (
              <>
                <span className={look.parts.half} data-half="" onMouseEnter={() => preview(n - 0.5)} onClick={pick(n - 0.5)} />
                <span className={look.parts.whole} data-full="" onMouseEnter={() => preview(n)} onClick={pick(n)} />
              </>
            )}
          </span>
        )
      })}
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </span>
  )
}
