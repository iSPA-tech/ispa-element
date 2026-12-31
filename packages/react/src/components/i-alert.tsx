'use client'

/*
 * What it does: Inline message in a status colour, with an icon, an optional title and an optional dismiss button.
 * Needs: @ispa-tech/element-css/alert.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/alert
 */
import { alertRecipe, bemClasses, CLOSE_ICON, recipeValue, STATUS_ICONS } from '@ispa-tech/element-core'
import { useState, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IAlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** `default`, `info`, `success`, `warning`, `danger` (`error` is the same), or `none` for a class of your own; anything else renders as `default`. */
  variant?: string
  /** A heading. It makes the box and the icon larger. */
  title?: ReactNode
  /** The level of the title in the outline of the page. Default 3. The size does not change. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  /** Left border in the colour of the variant. */
  accent?: boolean
  /** False leaves the icon out. */
  showIcon?: boolean
  /** Content at the end, such as a button. */
  action?: ReactNode
  /** End with a button that takes the alert away. */
  dismissible?: boolean
  /** Shown or not. Left out, the alert hides by itself when it is dismissed. */
  open?: boolean
  onDismiss?: (event: MouseEvent<HTMLButtonElement>) => void
}

export function IAlert({ variant, title, headingLevel = 3, accent, showIcon = true, action, dismissible, open, onDismiss, className, children, ...rest }: IAlertProps) {
  const { t } = useIspaConfig()
  const [dismissed, setDismissed] = useState(false)
  if (!(open ?? !dismissed)) return null

  const tone = recipeValue(alertRecipe, 'tone', variant === 'error' ? 'danger' : variant)
  const rich = Boolean(title)
  const Heading = `h${headingLevel}` as const
  const { root, parts } = bemClasses(alertRecipe, {
    tone,
    layout: rich ? 'rich' : 'plain',
    accent,
    beside: showIcon && !rich,
    'beside-rich': showIcon && rich,
    pushed: !action,
  })
  return (
    // Announced at once only when the person must act.
    <div role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'} {...rest} className={cx(root, className)}>
      <div className={parts.row}>
        {showIcon && (
          <svg className={parts.icon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" clipRule="evenodd" d={STATUS_ICONS[tone] ?? STATUS_ICONS.default} />
          </svg>
        )}
        <div className={parts.body}>
          {rich && (
            <Heading className={parts.title} data-part="title">
              {title}
            </Heading>
          )}
          <div className={parts.message} data-part="message">
            {children}
          </div>
        </div>
        {action && (
          <div className={parts.action} data-part="action">
            {action}
          </div>
        )}
        {dismissible && (
          <div className={parts.end}>
            <div className={parts.pull}>
              <button
                type="button"
                className={parts.dismiss}
                aria-label={t('ispa.alert.dismiss', 'Dismiss')}
                onClick={(event) => {
                  setDismissed(true)
                  onDismiss?.(event)
                }}
              >
                <svg className={parts['dismiss-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" clipRule="evenodd" d={CLOSE_ICON} />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
