'use client'

/*
 * What it does: Trail of links from the home page to the current page.
 * Needs: @ispa-tech/element-css/breadcrumb.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/breadcrumb
 */
import { bemClasses, breadcrumbRecipe, safeHref } from '@ispa-tech/element-core'
import type { HTMLAttributes } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface Crumb {
  key?: string
  label: string
  href?: string
  /** Without `href`, the crumb is a button that looks like the link. */
  onClick?: () => void
}

export interface IBreadcrumbProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The trail from the home page down to the current page, which is shown as text. */
  items: Crumb[]
  /** `chevron` or `slash`. */
  separator?: string
  /** Accessible name of the navigation. */
  label?: string
}

export function IBreadcrumb({ items, separator = 'chevron', label, className, ...rest }: IBreadcrumbProps) {
  const { t } = useIspaConfig()
  const { root, parts } = bemClasses(breadcrumbRecipe)

  return (
    <nav aria-label={label || t('ispa.breadcrumb.label', 'Breadcrumb')} {...rest} className={cx(root, className)}>
      <ol className={parts.list}>
        {items.map((crumb, index) => {
          const last = index === items.length - 1
          const href = safeHref(crumb.href)
          const shared = { className: parts.link, title: crumb.label, onClick: crumb.onClick }
          return (
            <li key={crumb.key ?? index} className={parts.item}>
              {!last && href ? (
                <a {...shared} href={href}>
                  {crumb.label}
                </a>
              ) : !last && !crumb.href && crumb.onClick ? (
                <button {...shared} type="button">
                  {crumb.label}
                </button>
              ) : (
                <span className={parts.current} aria-current={last ? 'page' : undefined} title={crumb.label}>
                  {crumb.label}
                </span>
              )}
              {!last && (
                <span className={parts.separator} data-part="separator" aria-hidden="true">
                  {separator === 'slash' ? (
                    '/'
                  ) : (
                    <svg className={parts.chevron} viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" clipRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" />
                    </svg>
                  )}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
