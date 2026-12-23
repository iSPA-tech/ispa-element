/*
 * What it does: Bordered box that groups related content under an optional title bar.
 * Needs: ISkeleton; @ispa-tech/element-css/card.css and, for `loading`, skeleton.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.io/components/card
 */
import { bemClasses, cardRecipe } from '@ispa-tech/element-core'
import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '../config'
import { ISkeleton } from './i-skeleton'

export interface ICardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Give a heading element when the card is a section of the page. */
  title?: ReactNode
  /** Content at the end of the title bar. */
  extra?: ReactNode
  /** `default` or `small`. */
  size?: string
  bordered?: boolean
  /** Shows skeleton lines in place of the content. */
  loading?: boolean
}

export function ICard({ title, extra, size, bordered = true, loading, className, children, ...rest }: ICardProps) {
  const { root, parts } = bemClasses(cardRecipe, { size, bordered })
  return (
    <div {...rest} className={cx(root, className)} aria-busy={loading || undefined}>
      {(title || extra) && (
        <div className={parts.head} data-part="head">
          <div className={parts.title} data-part="title">
            {title}
          </div>
          {extra && (
            <div className={parts.extra} data-part="extra">
              {extra}
            </div>
          )}
        </div>
      )}
      <div className={parts.body} data-part="body">
        {loading ? <ISkeleton lines={4} /> : children}
      </div>
    </div>
  )
}
