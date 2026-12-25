'use client'

/*
 * What it does: Panel that lists what needs the operator, one row per item with a count, a label and where to handle it.
 * Needs: @ispa-tech/element-css/attention-strip.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/attention-strip
 */
import { attentionStripRecipe, bemClasses, safeHref } from '@ispa-tech/element-core'
import { useId, type HTMLAttributes } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface AttentionItem {
  key: string
  /** `true` marks a yes/no condition, shown as "!". A row with 0 or `false` is not shown. */
  count: number | boolean
  label: string
  description?: string
  /** Text of the link or button. */
  action?: string
  /** `danger`; anything else is a warning. */
  tone?: string
  primary?: boolean
  /** Gives the row a link. */
  href?: string
  /** Without `href`, gives the row a button. */
  onAction?: () => void
  disabled?: boolean
}

export interface IAttentionStripProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  items: AttentionItem[]
  /** Maximum number of rows shown. */
  max?: number
  title?: string
}

const KEY = 'text.dashboard.attention.'
const weight = (item: AttentionItem) => (item.count === true ? 1 : Number(item.count) || 0)
const toneOf = (item: AttentionItem) => (item.tone === 'danger' ? 'danger' : 'warning')

export function IAttentionStrip({ items, max = 6, title, className, ...rest }: IAttentionStripProps) {
  const { t } = useIspaConfig()
  const titleId = useId()
  // Danger first, then by count, both keeping the given order between equals.
  const rows = items
    .filter((item) => weight(item) > 0)
    .sort((a, b) => Number(toneOf(b) === 'danger') - Number(toneOf(a) === 'danger') || weight(b) - weight(a))
    .slice(0, max)
  if (!rows.length) return null
  const { root, parts } = bemClasses(attentionStripRecipe, { tone: false, look: false })

  return (
    <section aria-labelledby={titleId} {...rest} className={cx(root, className)}>
      <header className={parts.header}>
        <span id={titleId} className={parts.title}>
          {title ?? t(`${KEY}title`, 'Needs attention')}
        </span>
        <span className={parts.total}>{rows.length}</span>
      </header>
      <div role="list" className={parts.list}>
        {rows.map((item) => {
          const row = bemClasses(attentionStripRecipe, { tone: toneOf(item), look: item.primary ? 'primary' : 'secondary', pressable: true }).parts
          const href = safeHref(item.href)
          const action = item.action || t(`${KEY}open`, 'Handle')
          return (
            <div key={item.key} role="listitem" className={row.row} data-tone={toneOf(item)}>
              <span className={row.count} data-part="count">
                {item.count === true ? '!' : item.count}
              </span>
              <div className={row.body}>
                <div className={row.label}>{item.label}</div>
                {item.description && <div className={row.description}>{item.description}</div>}
              </div>
              {href && !item.disabled ? (
                <a href={href} className={row.action} data-part="action">
                  {action}
                </a>
              ) : href || item.onAction ? (
                <button type="button" disabled={item.disabled} onClick={item.onAction} className={row.action} data-part="action">
                  {action}
                </button>
              ) : null}
            </div>
          )
        })}
      </div>
    </section>
  )
}
