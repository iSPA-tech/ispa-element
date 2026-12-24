/*
 * What it does: Outcome of an action or a page state, with an icon, a title, a line of explanation and actions.
 * Needs: @ispa-tech/element-css/result.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.io/components/result
 */
import { bemClasses, recipeValue, resultRecipe, STATUS_ICONS } from '@ispa-tech/element-core'
import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '../config'

export interface IResultProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** `success`, `error`, `warning`, `info`, `404`, `403` or `500`; anything else renders as `info`. */
  status?: string
  /** The outcome. */
  title?: ReactNode
  /** One line of explanation. */
  subTitle?: ReactNode
  /** In place of the status icon. */
  icon?: ReactNode
  /** Actions under the text. */
  extra?: ReactNode
}

// The HTTP codes have no illustration: 404 and 403 read as a warning, 500 as an error.
const CODES: Record<string, string> = { '500': 'error', '404': 'warning', '403': 'warning' }

export function IResult({ status = 'info', title, subTitle, icon, extra, className, children, ...rest }: IResultProps) {
  const kind = recipeValue(resultRecipe, 'status', Object.hasOwn(CODES, status) ? CODES[status] : status)
  const { root, parts } = bemClasses(resultRecipe, { status: kind })

  return (
    <div {...rest} className={cx(root, className)}>
      <div className={parts.icon} data-part="icon">
        {icon ?? (
          <svg className={parts['icon-svg']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" clipRule="evenodd" d={STATUS_ICONS[(kind === 'error' ? 'danger' : kind) as keyof typeof STATUS_ICONS]} />
          </svg>
        )}
      </div>
      {title && (
        <h2 className={parts.title} data-part="title">
          {title}
        </h2>
      )}
      {subTitle && (
        <p className={parts.subtitle} data-part="subtitle">
          {subTitle}
        </p>
      )}
      {extra && (
        <div className={parts.extra} data-part="extra">
          {extra}
        </div>
      )}
      {children && (
        <div className={parts.content} data-part="content">
          {children}
        </div>
      )}
    </div>
  )
}
