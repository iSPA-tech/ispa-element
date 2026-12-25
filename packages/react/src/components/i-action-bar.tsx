'use client'

/*
 * What it does: A bar pinned to the bottom of the window that offers the next step for unsaved changes or for the rows that are selected.
 * Needs: @ispa-tech/element-css/action-bar.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/action-bar
 */
import { actionBarRecipe, bemClasses } from '@ispa-tech/element-core'
import type { HTMLAttributes, ReactNode } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IActionBarProps extends HTMLAttributes<HTMLDivElement> {
  /** Whether the bar is shown. */
  open?: boolean
  /** `unsaved` or `bulk`: which message is used when there are no children. */
  variant?: string
  /** How many rows are selected; used by `bulk`. */
  count?: number
  /** The buttons at the end. */
  actions?: ReactNode
}

export function IActionBar({ open = false, variant = 'unsaved', count = 0, actions, className, children, ...rest }: IActionBarProps) {
  const { t } = useIspaConfig()
  const { root, parts } = bemClasses(actionBarRecipe)
  const text =
    variant === 'bulk'
      ? t('ispa.action-bar.selected', '{n} selected').replace('{n}', String(Number.isFinite(count) ? count : 0))
      : t('ispa.action-bar.unsaved', 'You have unsaved changes')
  return (
    // `hidden` alone takes the bar out of the tab order too. It stays in the page, so that its message is announced when it changes.
    <div {...rest} className={cx(root, className)} hidden={!open} data-variant={variant}>
      <div className={parts.panel}>
        <p className={parts.message} role="status" aria-live="polite" data-part="message">
          {children ?? text}
        </p>
        {actions && (
          <div className={parts.actions} data-part="actions">
            {actions}
          </div>
        )}
      </div>
    </div>
  )
}
