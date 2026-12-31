'use client'

/*
 * What it does: Host for confirmation dialogs raised from code, with a title, a message, and OK and Cancel buttons.
 * Needs: from @ispa-tech/element-css: confirm.css, button.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/confirm
 */
import { bemClasses, confirmRecipe, modalDialog, STATUS_ICONS, isImeKey, readsSame } from '@ispa-tech/element-core'
import { useId, useRef, useState, useSyncExternalStore, type HTMLAttributes, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useIspaConfig } from '../config'
import { answerCancel, answerOk, noDialogs, openDialogs, subscribe, type ConfirmEntry } from '../confirm'
import { cx } from '../cx'
import { useBrowserLayoutEffect } from '../field'
import { IButton } from './i-button'

/** Attributes of the dialog. The questions come from `confirm`. */
export type IConfirmProps = Omit<HTMLAttributes<HTMLDialogElement>, 'children' | 'role'>

/** Put one near the root of the application, inside `IspaProvider`. It draws nothing until `confirm` is called. */
export function IConfirm({ className, ...rest }: IConfirmProps) {
  const list = useSyncExternalStore(subscribe, openDialogs, noDialogs)
  const entry = list.at(-1)
  const open = entry !== undefined
  const id = useId()
  const ids = { title: `${id}-title`, content: `${id}-content`, field: `${id}-field` }
  // The dialog is a portal, which a server cannot render: it is built the first time it opens, and kept. Before the browser paints: until it is
  // open the page can still be pressed, and a double press would ask twice.
  const [built, setBuilt] = useState(false)
  useBrowserLayoutEffect(() => {
    if (open) setBuilt(true)
  }, [open])

  const dialog = useRef<HTMLDialogElement>(null)
  // One controller for each time the dialog is in the page (StrictMode mounts it twice). It opens and closes the dialog, holds the page still
  // and gives the focus back. The parts below run their effects before this one, so the first focus is asked for here.
  const [control, setControl] = useState<ReturnType<typeof modalDialog>>()
  useBrowserLayoutEffect(() => {
    if (!built) return
    const made = modalDialog({
      open: () => openDialogs().length > 0,
      keyboard: () => true,
      maskClosable: () => false,
      requestClose: () => {
        const top = openDialogs().at(-1)
        if (top) answerCancel(top.id)
      },
      changed: () => {},
      settled: (fn) => void setTimeout(fn),
    })
    const el = dialog.current!
    made.setDialog(el)
    setControl(made)
    // The event of a file input in the content has the same name: only the dialog's own counts.
    const onCancel = (event: Event) => event.target === el && made.onCancel(event)
    el.addEventListener('cancel', onCancel)
    return () => {
      el.removeEventListener('cancel', onCancel)
      made.destroy()
    }
  }, [built])

  const start = useRef<HTMLElement>(null)
  const answer = useRef<HTMLElement>(null)
  useBrowserLayoutEffect(() => control?.sync(), [control, open])
  // Each question starts on its field, on Cancel (it destroys something) or on OK; also one that comes back from under another.
  useBrowserLayoutEffect(() => {
    if (control && entry) (start.current ?? answer.current)?.focus()
  }, [control, entry?.id])
  // It did not work: back to the two answers, so that the person can try again or cancel.
  useBrowserLayoutEffect(() => {
    if (entry?.failures) answer.current?.focus()
  }, [entry?.failures])

  if (!built) return null
  const { root } = bemClasses(confirmRecipe)
  return createPortal(
    <dialog
      aria-labelledby={entry?.config.title ? ids.title : undefined}
      aria-describedby={entry?.config.content ? ids.content : undefined}
      {...rest}
      ref={dialog}
      role="alertdialog"
      className={cx('i-confirm', root, className)}
      data-part="root"
    >
      {entry && <Question key={entry.id} entry={entry} ids={ids} start={start} answer={answer} />}
    </dialog>,
    document.body,
  )
}

interface QuestionProps {
  entry: ConfirmEntry
  ids: { title: string; content: string; field: string }
  start: RefObject<HTMLElement | null>
  answer: RefObject<HTMLElement | null>
}

function Question({ entry: { id, config, busy }, ids, start, answer }: QuestionProps) {
  const { t } = useIspaConfig()
  const [typed, setTyped] = useState('')
  const danger = config.okType === 'danger' || config.okButtonProps?.danger === true
  const { type = 'confirm' } = config
  const tone = type === 'error' || (danger && !['info', 'success'].includes(type)) ? 'destroy' : type
  const { parts } = bemClasses(confirmRecipe, { tone, titled: Boolean(config.title) })
  const icon = type === 'error' ? 'danger' : type === 'info' || type === 'success' ? type : 'warning'

  const expected = config.confirmText?.trim() ?? ''
  const off = config.okButtonProps?.disabled === true || (expected !== '' && !readsSame(typed.trim(), expected))
  const ok = () => void (!off && answerOk(id))
  // One text with a place in it, because the words stand in another order in other languages.
  const [before, after] = t('ispa.confirm.type-to-confirm', 'Type {text} to confirm').split('{text}')
  const cancels = config.okCancel !== false
  // While it is busy Cancel is disabled and cannot take the focus.
  const onCancel = danger && !busy
  const on = (ref: RefObject<HTMLElement | null>) => ref as RefObject<HTMLButtonElement | null>

  return (
    <div className={parts.body}>
      <div className={parts.message}>
        <svg className={parts.icon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="icon">
          <path fillRule="evenodd" clipRule="evenodd" d={STATUS_ICONS[icon]} />
        </svg>
        <div className={parts.text}>
          {config.title && (
            <h2 id={ids.title} className={parts.title} data-part="title">
              {config.title}
            </h2>
          )}
          {config.content && (
            <div id={ids.content} className={parts.content} data-part="content">
              {config.content}
            </div>
          )}
          {expected && (
            <div className={parts['confirm-text']} data-part="confirm-text">
              <label htmlFor={ids.field} className={parts.label}>
                {before}
                <strong className={parts.expected}>{expected}</strong>
                {after}
              </label>
              <input
                ref={start as RefObject<HTMLInputElement | null>}
                id={ids.field}
                className={parts.field}
                type="text"
                value={typed}
                readOnly={busy}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                data-part="field"
                onChange={(event) => setTyped(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || isImeKey(event.nativeEvent)) return
                  event.preventDefault()
                  ok()
                }}
              />
            </div>
          )}
        </div>
      </div>
      <div className={parts.actions} data-part="actions">
        {cancels && (
          <IButton ref={onCancel ? on(answer) : undefined} className={parts.answer} size="base" disabled={busy} data-part="cancel" onClick={() => answerCancel(id)}>
            {config.cancelText || t('ispa.confirm.cancel', 'Cancel')}
          </IButton>
        )}
        <IButton ref={onCancel && cancels ? undefined : on(answer)} className={parts.answer} size="base" variant="primary" danger={danger} loading={busy} disabled={off} data-part="ok" onClick={ok}>
          {config.okText || t('ispa.confirm.ok', 'OK')}
        </IButton>
      </div>
    </div>
  )
}
