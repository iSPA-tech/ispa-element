'use client'

/*
 * What it does: Small pill label in a status colour, with an optional leading dot and an optional remove button.
 * Needs: @ispa-tech/element-css/badge.css and, once per page, @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/badge
 */
import { badgeRecipe, bemClasses, recipeValue } from '@ispa-tech/element-core'
import type { HTMLAttributes, MouseEvent } from 'react'
import { useIspaConfig } from '../config'

export interface IBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onClick'> {
  /** `default`, `secondary`, `primary`, `success`, `warning`, `danger`, `info`, or `none` for a class of your own; anything else renders as `default`. */
  variant?: string
  /** `sm`, `md` or `lg`; anything else renders as `md`. */
  size?: string
  /** Leading dot in the text colour. */
  dot?: boolean
  /** End with a remove button. */
  dismissible?: boolean
  /** The remove button was pressed. The badge stays until the page takes it away. */
  onDismiss?: (event: MouseEvent<HTMLButtonElement>) => void
  /** Also the remove button only, as in Vue: a badge itself is not a control. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void
}

export function IBadge({ variant, size, dot, dismissible, onDismiss, onClick, className, children, ...rest }: IBadgeProps) {
  const { t } = useIspaConfig()
  const large = recipeValue(badgeRecipe, 'size', size) === 'lg'
  const classes = bemClasses(badgeRecipe, { variant, size, dismissible, dot: dot && !large, 'dot-lg': dot && large })
  return (
    <span {...rest} className={[classes.root, className].filter(Boolean).join(' ')}>
      {dot && (
        <svg className={classes.parts.dot} fill="currentColor" viewBox="0 0 8 8" aria-hidden="true">
          <circle cx="4" cy="4" r="3" />
        </svg>
      )}
      {children}
      {dismissible && (
        <button
          type="button"
          className={classes.parts.remove}
          aria-label={t('ispa.badge.remove', 'Remove')}
          onClick={(event) => {
            onClick?.(event)
            onDismiss?.(event)
          }}
        >
          <svg className={classes.parts['remove-icon']} stroke="currentColor" fill="none" viewBox="0 0 8 8" aria-hidden="true">
            <path strokeLinecap="round" strokeWidth="1.5" d="M1 1l6 6m0-6L1 7" />
          </svg>
        </button>
      )}
    </span>
  )
}
