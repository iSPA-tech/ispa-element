'use client'

/*
 * What it does: Placeholder for a list or panel with nothing in it, with an icon, a title, a short explanation and one action.
 * Needs: @ispa-tech/element-css/empty.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/empty
 */
import { bemClasses, emptyRecipe } from '@ispa-tech/element-core'
import type { HTMLAttributes, ReactNode } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IEmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** A picture for the circle, 24px (20px in the simple look). Left out, an inbox. */
  icon?: ReactNode
  /** What is missing. */
  title?: ReactNode
  /** One sentence on why it is empty or what to do next. */
  description?: ReactNode
  /** The small look of a table or a select. */
  simple?: boolean
  action?: ReactNode
}

const INBOX =
  'M19 3H5A2 2 0 0 0 3 5V19A2 2 0 0 0 5 21H19A2 2 0 0 0 21 19V5A2 2 0 0 0 19 3M5 19V17H8.13A4.13 4.13 0 0 0 9.4 19M19 19H14.6A4.13 4.13 0 0 0 15.87 17H19M19 15H14V16A2 2 0 0 1 10 16V15H5V5H19Z'

export function IEmpty({ icon, title, description, simple, action, className, ...rest }: IEmptyProps) {
  const { t } = useIspaConfig()
  const { root, parts } = bemClasses(emptyRecipe, { look: simple ? 'simple' : 'default' })
  const size = simple ? 20 : 24

  return (
    <div {...rest} className={cx(root, className)}>
      <div className={parts.image} data-part="image">
        <span className={parts.circle}>
          {icon ?? (
            <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d={INBOX} />
            </svg>
          )}
        </span>
      </div>
      <p className={parts.title} data-part="title">
        {title || t('ispa.empty.title', 'Nothing here yet')}
      </p>
      {description && (
        <p className={parts.description} data-part="description">
          {description}
        </p>
      )}
      {action && (
        <div className={parts.action} data-part="action">
          {action}
        </div>
      )}
    </div>
  )
}
