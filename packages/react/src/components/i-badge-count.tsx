/*
 * What it does: Count or dot on the corner of an element, or a status dot with a text.
 * Needs: @ispa-tech/element-css/badge-count.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.io/components/badge-count
 */
import { badgeCountRecipe, bemClasses } from '@ispa-tech/element-core'
import type { HTMLAttributes } from 'react'
import { cx } from '../config'

export interface IBadgeCountProps extends HTMLAttributes<HTMLSpanElement> {
  count?: number | string | null
  /** A small dot in place of the number. */
  dot?: boolean
  /** Above this, the count shows as `99+`. */
  overflowCount?: number
  showZero?: boolean
  /** A coloured dot before `text`, inline: `success`, `processing`, `default`, `error` or `warning`. */
  status?: string
  text?: string
  /** `[x, y]` in pixels, from the top right corner. */
  offset?: [number, number]
  /** What a screen reader hears in place of the number or the dot. */
  label?: string
}

export function IBadgeCount({ count = null, dot, overflowCount = 99, showZero, status, text, offset, label, className, children, ...rest }: IBadgeCountProps) {
  const wraps = children != null && typeof children !== 'boolean'
  const { root, parts } = bemClasses(badgeCountRecipe, { kind: status ? 'inline' : 'corner', status: status || false, wraps })

  if (status) {
    return (
      <span {...rest} className={cx(root, className)}>
        <span className={parts.status} aria-hidden="true" data-part="status" />
        {text && (
          <span className={parts.text} data-part="text">
            {text}
          </span>
        )}
      </span>
    )
  }

  const n = Number(count)
  const shown = count === null || count === '' || (n === 0 && !showZero) ? null : Number.isNaN(n) ? String(count) : n > overflowCount ? `${overflowCount}+` : String(n)
  const style = wraps && offset ? { marginRight: -offset[0], marginTop: offset[1] } : undefined
  const hidden = label ? true : undefined

  return (
    <span {...rest} className={cx(root, className)}>
      {children}
      {dot ? (
        <span className={parts.dot} style={style} data-part="dot" aria-hidden={hidden} />
      ) : shown !== null ? (
        <span className={parts.count} style={style} data-part="count" aria-hidden={hidden}>
          {shown}
        </span>
      ) : null}
      {label && (dot || shown !== null) && <span className={parts.label}>{label}</span>}
    </span>
  )
}
