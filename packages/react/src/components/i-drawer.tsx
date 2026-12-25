'use client'

/*
 * What it does: Panel that slides in from an edge of the screen over the page, with a title, a body and an optional footer, on a native modal dialog element.
 * Needs: @ispa-tech/element-css/drawer.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/drawer
 */
import { bemClasses, CLOSE_ICON, cssLength, drawerRecipe, modalDialog, recipeValue } from '@ispa-tech/element-core'
import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IDrawerProps extends Omit<HTMLAttributes<HTMLDialogElement>, 'title'> {
  open: boolean
  /** The person asked to close: the close button, Escape or a press on the dark area. The page decides whether to close. */
  onClose?: () => void
  /** The drawer has opened or closed, and the focus is where it belongs. */
  onAfterOpenChange?: (open: boolean) => void
  title?: ReactNode
  /** Content at the end of the header. */
  extra?: ReactNode
  footer?: ReactNode
  /** `right`, `left`, `top` or `bottom`; anything else is the right edge. */
  placement?: string
  /** Width on the left and right: a number is pixels; a string is any CSS length. */
  width?: number | string
  /** Height on the top and bottom. */
  height?: number | string
  /** Show the close button. */
  closable?: boolean
  /** A press on the dark area asks to close. */
  maskClosable?: boolean
  /** Escape asks to close. */
  keyboard?: boolean
  /** Take the content out of the page while the drawer is closed. */
  destroyOnClose?: boolean
}

export function IDrawer({
  open, onClose, onAfterOpenChange, title, extra, footer, placement, width = 378, height = 378, closable = true, maskClosable = true, keyboard = true, destroyOnClose = false,
  className, children, ...rest
}: IDrawerProps) {
  const { t } = useIspaConfig()
  const titleId = useId()
  // The dialog is built the first time it opens and kept; the content goes on closing with `destroyOnClose`.
  // It is a portal, which a server cannot render, so it waits for the page.
  const [built, setBuilt] = useState(false)
  useEffect(() => {
    if (open) setBuilt(true)
  }, [open])

  const dialog = useRef<HTMLDialogElement>(null)
  const latest = useRef({ open, onClose, onAfterOpenChange, maskClosable, keyboard })
  useEffect(() => void (latest.current = { open, onClose, onAfterOpenChange, maskClosable, keyboard }))
  const [events, setEvents] = useState<ReturnType<typeof modalDialog>>()

  // One controller for each time the dialog is in the page (StrictMode mounts it twice).
  useEffect(() => {
    if (!built) return
    const control = modalDialog({
      open: () => latest.current.open,
      keyboard: () => latest.current.keyboard,
      maskClosable: () => latest.current.maskClosable,
      requestClose: () => latest.current.onClose?.(),
      changed: (now) => latest.current.onAfterOpenChange?.(now),
      settled: (fn) => void setTimeout(fn),
    })
    control.setDialog(dialog.current)
    setEvents(control)
    return control.destroy
  }, [built])
  useEffect(() => events?.sync(), [events, open])
  // React has no `onCancel` that can be told from the one of a file input inside the drawer, so the listener is on the element.
  useEffect(() => {
    const el = dialog.current
    if (!el || !events) return
    const onCancel = (event: Event) => event.target === el && events.onCancel(event)
    el.addEventListener('cancel', onCancel)
    return () => el.removeEventListener('cancel', onCancel)
  }, [events])

  if (!built) return null
  const edge = recipeValue(drawerRecipe, 'placement', placement)
  const { root, parts } = bemClasses(drawerRecipe, { placement: edge })
  const sideways = edge === 'left' || edge === 'right'
  return createPortal(
    <dialog
      aria-labelledby={title ? titleId : undefined}
      {...rest}
      ref={dialog}
      className={cx(root, className)}
      data-part="root"
      onMouseDown={(event) => events?.onMousedown(event.nativeEvent)}
      onClick={(event) => {
        // React sends the clicks of a portal inside the content up to here too: those are not on this dialog.
        if (dialog.current?.contains(event.target as Node)) events?.onClick(event.nativeEvent)
      }}
    >
      <div className={parts.wrap} data-mask="" data-part="wrap">
        <div className={parts.panel} style={sideways ? { width: cssLength(width) } : { height: cssLength(height) }} data-part="panel">
          {(title || extra || closable) && (
            <div className={parts.header} data-part="header">
              {closable && (
                <button type="button" className={parts.close} aria-label={t('ispa.drawer.close', 'Close')} data-part="close" onClick={() => onClose?.()}>
                  <svg className={parts['close-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" clipRule="evenodd" d={CLOSE_ICON} />
                  </svg>
                </button>
              )}
              {title && (
                <h2 id={titleId} className={parts.title} data-part="title">
                  {title}
                </h2>
              )}
              {extra && (
                <div className={parts.extra} data-part="extra">
                  {extra}
                </div>
              )}
            </div>
          )}
          {(open || !destroyOnClose) && (
            <div className={parts.body} data-part="body">
              {children}
            </div>
          )}
          {footer && (
            <div className={parts.footer} data-part="footer">
              {footer}
            </div>
          )}
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
