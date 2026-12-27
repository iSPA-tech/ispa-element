'use client'

/*
 * What it does: A bar pinned to the bottom of the window that offers the next step for unsaved changes or for the rows that are selected.
 * Needs: @ispa-tech/element-css/action-bar.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/action-bar
 */
import { actionBarRecipe, bemClasses, releaseFocus, watchEdgeOffset } from '@ispa-tech/element-core'
import { useEffect, useRef, type FocusEvent, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { useBrowserLayoutEffect, useForwarded } from '../field'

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

export function IActionBar({ open = false, variant = 'unsaved', count = 0, actions, className, children, onFocus, ...rest }: IActionBarProps) {
  const { t } = useIspaConfig()
  const { root, parts } = bemClasses(actionBarRecipe)
  const text =
    variant === 'bulk'
      ? t('ispa.action-bar.selected', '{n} selected').replace('{n}', String(Number.isFinite(count) ? count : 0))
      : t('ispa.action-bar.unsaved', 'You have unsaved changes')
  // React 19 gives the ref of the page as a prop.
  const [bar, setBar] = useForwarded<HTMLDivElement>((rest as { ref?: Ref<HTMLDivElement> }).ref ?? null)
  // The height the bar takes, so that what is fixed to the bottom of the window can stack above it.
  useEffect(() => watchEdgeOffset(bar.current!, '--ispa-action-bar-offset', 12), [])
  // The button that closes the bar is inside it: the focus goes back before the browser drops it with the hidden bar.
  const returnTo = useRef<HTMLElement | null>(null)
  useBrowserLayoutEffect(() => {
    if (!open && bar.current) releaseFocus(bar.current, returnTo.current)
  }, [open])
  function focus(event: FocusEvent<HTMLDivElement>) {
    const from = event.relatedTarget
    if (from instanceof HTMLElement && !event.currentTarget.contains(from)) returnTo.current = from
    onFocus?.(event)
  }
  return (
    // `hidden` alone takes the bar out of the tab order too. It stays in the page, so that its message is announced when it changes.
    <div {...rest} ref={setBar} onFocus={focus} className={cx(root, className)} hidden={!open} data-variant={variant}>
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
