'use client'

/*
 * What it does: Small confirmation that opens beside the element that was clicked, with OK and Cancel.
 * Needs: @ispa-tech/element-css/popconfirm.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/popconfirm
 */
import { anchorTo, bemClasses, ownPanel, popconfirmRecipe, STATUS_ICONS, type Placement, isImeKey } from '@ispa-tech/element-core'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IPopconfirmProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onCancel'> {
  /** The element that asks: a click on it opens the panel. */
  children?: ReactNode
  /** The question. */
  title?: ReactNode
  /** One more line under the question. */
  description?: ReactNode
  okText?: string
  cancelText?: string
  /** The action of OK destroys something: red. */
  danger?: boolean
  okDisabled?: boolean
  /** A click on the trigger opens nothing. */
  disabled?: boolean
  placement?: Placement
  /** Open or not. Left out, the popconfirm opens and closes by itself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** A promise keeps the panel open and OK busy until it settles. When it rejects, the panel stays open and OK can be pressed again. */
  onConfirm?: () => unknown
  onCancel?: () => void
}

// Only an element with a role that supports them may carry `aria-haspopup` and `aria-expanded`.
const EXPOSES = 'button, a[href], summary, [role="button"], [role="link"], [role="combobox"], [role="menuitem"]'
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function IPopconfirm({
  children, title, description, okText, cancelText, danger = false, okDisabled = false, disabled = false, placement = 'top', open, onOpenChange, onConfirm, onCancel,
  className, onKeyDown, onClick, ...rest
}: IPopconfirmProps) {
  const { t } = useIspaConfig()
  const id = useId()
  const ids = { title: `${id}-title`, description: `${id}-description` }
  const [inner, setInner] = useState(false)
  const shown = open ?? inner
  const [busy, setBusy] = useState(false)
  const waiting = useRef(false)
  const [refocus, setRefocus] = useState(0)
  // How often the panel has closed: an answer that comes late is not for a panel that was opened again.
  const closes = useRef(0)

  const wrap = useRef<HTMLSpanElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const okButton = useRef<HTMLButtonElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)
  // The wrapper has no box of its own, so the panel stands beside the first element in it.
  const anchor = () => (wrap.current?.firstElementChild as HTMLElement | null) ?? null
  // A button deeper in the trigger is the one that opens the panel for a screen reader.
  const control = () => {
    const el = anchor()
    return el?.matches(EXPOSES) ? el : (el?.querySelector<HTMLElement>(EXPOSES) ?? el)
  }

  const latest = useRef({ shown, onOpenChange })
  useBrowserLayoutEffect(() => void (latest.current = { shown, onOpenChange }))
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])
  const set = useCallback((next: boolean) => {
    if (next === latest.current.shown) return
    setInner(next)
    latest.current.onOpenChange?.(next)
  }, [])

  // Behind an open modal dialog a panel in the body would not show, so it goes into the dialog its trigger is in.
  useBrowserLayoutEffect(() => setHost(shown ? ((wrap.current?.closest('dialog[open]') as HTMLElement | null) ?? document.body) : null), [shown])
  useBrowserLayoutEffect(() => {
    const el = control()
    if (!el?.matches(EXPOSES)) return
    el.setAttribute('aria-haspopup', 'dialog')
    el.setAttribute('aria-expanded', String(shown))
  })
  useBrowserLayoutEffect(() => {
    const beside = anchor()
    if (!host || !beside || !panel.current) return
    ownPanel(panel.current, control() ?? beside)
    return anchorTo(beside, panel.current, { placement, offset: 8 })
  }, [host, placement])
  const opened = useRef(false)
  useBrowserLayoutEffect(() => {
    if (host) {
      opened.current = true
      // The focus starts on OK, so Enter confirms; a destructive question starts on Cancel, so a second Enter does not delete.
      // With OK disabled the panel takes it, so Escape and Tab still reach it.
      ;(danger ? cancelButton : okButton).current?.focus()
      if (!panel.current?.contains(document.activeElement)) panel.current?.focus()
    } else if (opened.current) {
      opened.current = false
      closes.current++
      waiting.current = false
      setBusy(false)
      // Back to the trigger, unless the person has already moved on to something else.
      const active = document.activeElement
      if (!active || active === document.body || !active.isConnected) control()?.focus()
    }
  }, [host])

  useBrowserLayoutEffect(() => {
    if (refocus && host) (danger ? cancelButton : okButton).current?.focus()
  }, [refocus])

  // A press outside the panel and the trigger closes it. It is not a cancel: nothing was answered.
  useEffect(() => {
    if (!shown) return
    const onOutside = (event: Event) => {
      const target = event.target as Node
      if (!panel.current?.contains(target) && !wrap.current?.contains(target)) set(false)
    }
    document.addEventListener('pointerdown', onOutside, true)
    return () => document.removeEventListener('pointerdown', onOutside, true)
  }, [shown, set])

  const close = () => {
    set(false)
    control()?.focus()
  }
  const keydown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (isImeKey(event.nativeEvent)) return
    if (event.key === 'Escape') {
      // Prevented as well as stopped: the browser would otherwise also cancel the dialog around the trigger.
      event.preventDefault()
      event.stopPropagation()
      close()
      return
    }
    if (event.key !== 'Tab') return
    const stops = [cancelButton.current, okButton.current].filter((el): el is HTMLButtonElement => !!el && !el.disabled)
    if (!stops.length) return
    const at = stops.indexOf(document.activeElement as HTMLButtonElement)
    event.preventDefault()
    stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length]!.focus()
  }

  const cancel = () => {
    if (waiting.current) return
    onCancel?.()
    close()
  }
  const confirm = async () => {
    if (waiting.current) return
    const before = closes.current
    let failed = false
    try {
      const result = onConfirm?.()
      if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
        waiting.current = true
        setBusy(true)
        await result
      }
    } catch {
      // The page reports its own error.
      failed = true
    }
    // Closed or gone while it waited: the person has moved on, and so has the focus.
    if (!alive.current || closes.current !== before || !latest.current.shown) return
    if (!failed) return close()
    // The panel stays open, as a confirm dialog does, so a failure does not look like success: OK can be pressed again.
    waiting.current = false
    setBusy(false)
    // Back to the answer the panel started on. Cancel is disabled until the next render, so the focus waits for it.
    setRefocus((count) => count + 1)
  }

  const tone = danger ? 'danger' : 'primary'
  const { root, parts } = bemClasses(popconfirmRecipe, { ok: busy ? `${tone}-busy` : okDisabled ? `${tone}-off` : tone, cancel: busy ? 'waiting' : 'ready' })
  return (
    <>
      {/* A click in a portal inside the trigger reaches this element in React only: it is not a click on the trigger. */}
      <span ref={wrap} className={parts.trigger} onClick={(event) => wrap.current!.contains(event.target as Node) && !disabled && set(!shown)}>
        {children}
      </span>
      {host &&
        createPortal(
          <div
            role="dialog"
            tabIndex={-1}
            aria-labelledby={ids.title}
            aria-describedby={description ? ids.description : undefined}
            {...rest}
            ref={panel}
            className={cx('i-popconfirm', root, className)}
            onKeyDown={keydown}
            // The panel is not inside the trigger's parents on the page, so its clicks do not reach them.
            onClick={(event) => {
              onClick?.(event)
              event.stopPropagation()
            }}
          >
            <div className={parts.body}>
              <svg className={parts.icon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="icon">
                <path fillRule="evenodd" clipRule="evenodd" d={STATUS_ICONS.warning} />
              </svg>
              <div className={parts.text}>
                <div id={ids.title} className={parts.title} data-part="title">
                  {title}
                </div>
                {description ? (
                  <div id={ids.description} className={parts.description} data-part="description">
                    {description}
                  </div>
                ) : null}
              </div>
            </div>
            <div className={parts.actions} data-part="actions">
              <button ref={cancelButton} type="button" className={parts.cancel} disabled={busy} aria-disabled={busy || undefined} data-part="cancel" onClick={cancel}>
                {cancelText || t('ispa.popconfirm.cancel', 'Cancel')}
              </button>
              <button
                ref={okButton}
                type="button"
                className={parts.ok}
                disabled={okDisabled}
                aria-disabled={busy || okDisabled || undefined}
                aria-busy={busy || undefined}
                data-part="ok"
                onClick={() => void confirm()}
              >
                {busy && <span className={parts.spinner} aria-hidden="true" />}
                {okText || t('ispa.popconfirm.ok', 'OK')}
              </button>
            </div>
          </div>,
          host,
        )}
    </>
  )
}
