'use client'

/*
 * What it does: Dialog over the page with a title, a body and OK and Cancel buttons, on a native modal dialog element.
 * Needs: from @ispa-tech/element-css: modal.css, button.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/modal
 */
import { bemClasses, CLOSE_ICON, cssLength, modalDialog, modalRecipe } from '@ispa-tech/element-core'
import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { FieldContext } from '../field'
import { IButton } from './i-button'

export interface IModalProps extends Omit<HTMLAttributes<HTMLDialogElement>, 'title'> {
  open: boolean
  /** The person asked to close: Cancel, the close button, Escape or a press on the dark area. The page decides whether to close. Not asked while OK is busy. */
  onClose?: () => void
  /** The same request, under the name of the button. */
  onCancel?: () => void
  /** OK was pressed. While a returned promise runs, the button is busy and the person cannot close the dialog. Closing is the page's work. */
  onOk?: () => void | Promise<unknown>
  /** The modal has opened or closed, and the focus is where it belongs. */
  onAfterOpenChange?: (open: boolean) => void
  title?: ReactNode
  /** `null` leaves the footer out; content replaces the two buttons. */
  footer?: ReactNode
  okText?: ReactNode
  cancelText?: ReactNode
  /** The look of OK: `primary`, `danger` (filled red, for an action that destroys something) or `default` (plain). */
  okType?: string
  /** A number is pixels; a string is any CSS length. */
  width?: number | string
  centered?: boolean
  closable?: boolean
  maskClosable?: boolean
  /** Escape asks to close. */
  keyboard?: boolean
  /** Take the content away after the dialog has closed, so that it starts anew the next time. By default it is kept, with what was typed in it. */
  destroyOnClose?: boolean
}

export function IModal({
  open, onClose, onCancel, onOk, onAfterOpenChange, title, footer, okText, cancelText, okType = 'primary', width = 520, centered, closable = true, maskClosable = true, keyboard = true, destroyOnClose = false,
  className, children, ...rest
}: IModalProps) {
  const { t } = useIspaConfig()
  const titleId = useId()
  const [busy, setBusy] = useState(false)
  // The dialog is built the first time it opens and kept. It is a portal, which a server cannot render, so it waits for the page.
  const [built, setBuilt] = useState(false)
  // The content of a dialog with `destroyOnClose` stays until the dialog has closed: gone earlier, the panel would be empty for a moment.
  const [content, setContent] = useState(false)
  useEffect(() => {
    if (!open) return
    setBuilt(true)
    setContent(true)
  }, [open])

  const cancel = () => {
    // While OK is being saved the outcome is not known: closing now would look like a cancel that did not happen.
    if (busy) return
    onCancel?.()
    onClose?.()
  }
  const dialog = useRef<HTMLDialogElement>(null)
  const latest = useRef({ open, cancel, onAfterOpenChange, maskClosable, keyboard })
  useEffect(() => void (latest.current = { open, cancel, onAfterOpenChange, maskClosable, keyboard }))
  const [events, setEvents] = useState<ReturnType<typeof modalDialog>>()

  useEffect(() => {
    if (!built) return
    const control = modalDialog({
      open: () => latest.current.open,
      keyboard: () => latest.current.keyboard,
      maskClosable: () => latest.current.maskClosable,
      requestClose: () => latest.current.cancel(),
      changed: (now) => {
        setContent(now)
        latest.current.onAfterOpenChange?.(now)
      },
      settled: (fn) => void setTimeout(fn),
    })
    control.setDialog(dialog.current)
    setEvents(control)
    return control.destroy
  }, [built])
  useEffect(() => events?.sync(), [events, open])
  useEffect(() => {
    const el = dialog.current
    if (!el || !events) return
    // A file input inside sends `cancel` too: only the dialog's own counts.
    const listener = (event: Event) => event.target === el && events.onCancel(event)
    el.addEventListener('cancel', listener)
    return () => el.removeEventListener('cancel', listener)
  }, [events])

  // The save that keeps OK busy now. The page closing the dialog ends it, so a dialog that is opened again is not held by an old answer.
  const saving = useRef<object | null>(null)
  useEffect(() => {
    if (open) return
    saving.current = null
    setBusy(false)
  }, [open])
  function ok() {
    const result = onOk?.()
    if (!result) return
    const run = (saving.current = {})
    setBusy(true)
    // A rejection is the page's way to keep the dialog open, and the page reports its own error: it is not an error of this component.
    const done = () => void (saving.current === run && setBusy(false))
    result.then(done, done)
  }

  if (!built) return null
  const { root, parts } = bemClasses(modalRecipe, { placement: centered ? 'centered' : 'top' })
  return createPortal(
    <FieldContext.Provider value={null}>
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
          <div className={parts.layout} data-mask="" data-part="layout">
            <div className={parts.panel} style={{ width: cssLength(width) }} data-part="panel">
              {title && (
                <div className={parts.header} data-part="header">
                  <h2 id={titleId} className={parts.title} data-part="title">
                    {title}
                  </h2>
                </div>
              )}
              <div className={parts.body} data-part="body">
                {(open || content || !destroyOnClose) && children}
              </div>
              {footer !== null && footer !== false && (
                <div className={parts.footer} data-part="footer">
                  {footer ?? (
                    <>
                      <IButton size="base" disabled={busy} data-part="cancel" onClick={cancel}>
                        {cancelText ?? t('ispa.modal.cancel', 'Cancel')}
                      </IButton>
                      <IButton size="base" variant={okType === 'primary' || okType === 'danger' ? 'primary' : 'default'} danger={okType === 'danger'} loading={busy} data-part="ok" onClick={ok}>
                        {okText ?? t('ispa.modal.ok', 'OK')}
                      </IButton>
                    </>
                  )}
                </div>
              )}
              {/* Last, so that the browser's first focus goes to the first control of the content. */}
              {closable && (
                <button type="button" disabled={busy} className={parts.close} aria-label={t('ispa.modal.close', 'Close')} data-part="close" onClick={cancel}>
                  <svg className={parts['close-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" clipRule="evenodd" d={CLOSE_ICON} />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </dialog>
    </FieldContext.Provider>,
    document.body,
  )
}
