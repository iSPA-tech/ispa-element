'use client'

/*
 * What it does: Text that turns into a field when the visitor presses its pencil, and is saved with Enter or the Save button.
 * Needs: from @ispa-tech/element-css: editable-text.css, and once per page tokens.css.
 * Docs: https://element.ispa.tech/components/editable-text
 */
import { bemClasses, editableTextRecipe, editOutcome, isImeKey } from '@ispa-tech/element-core'
import { useId, useLayoutEffect, useRef, useState, type ElementType, type HTMLAttributes, type KeyboardEvent } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IEditableTextProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onCancel' | 'children'> {
  /** The text. A saved text stays shown until the page gives another one. */
  value?: string
  /** The name of the field: it names the field and, in "Edit {label}", the pencil. */
  label: string
  /** Shown, muted, while the text is empty. */
  placeholder?: string
  /** Longest text in the field; 0 means no limit. */
  maxLength?: number
  /** An empty text is refused with a message. Turn off to allow saving an empty text. */
  required?: boolean
  /** The element that shows the text: `span`, `p`, `div`, `strong` or `h1` to `h6`. */
  as?: string
  /** The text without the pencil. */
  readOnly?: boolean
  /** A message of the page, below the text. */
  error?: string
  /** A returned string, or a promise of one, is an error: the field opens again with it. */
  onSave?: (value: string) => unknown
  onCancel?: () => void
}

const TAGS = ['span', 'p', 'div', 'strong', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']
type Phase = 'display' | 'editing' | 'saving'
type Focus = 'start' | 'field' | 'pencil'

export function IEditableText({
  value = '', label, placeholder = '', maxLength = 0, required = true, as = 'span', readOnly = false, error = '', onSave, onCancel, className, onKeyDown, ...rest
}: IEditableTextProps) {
  const config = useIspaConfig()
  const t = (key: string, fallback: string) => config.t(`ispa.editable-text.${key}`, fallback)
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const pencil = useRef<HTMLButtonElement>(null)

  const [text, setText] = useState({ value, current: value })
  if (text.value !== value) setText({ value, current: value })
  const current = text.value === value ? text.current : value
  const [draft, setDraft] = useState('')
  const [message, setMessage] = useState('')
  const [phaseState, setPhaseState] = useState<Phase>('display')
  // Handlers that run one after another (Enter, then the blur of the field that goes) see the phase before the next render.
  const phase = useRef<Phase>(phaseState)
  const setPhase = (next: Phase) => {
    phase.current = next
    setPhaseState(next)
  }
  const shownPhase: Phase = readOnly ? 'display' : phaseState

  // The focus moves after the next render. Apart from the start of an edit, it follows only when it was on this component
  // (or nowhere): a visitor who tabbed away while a save ran is not pulled back.
  const focusNext = useRef<Focus | null>(null)
  useLayoutEffect(() => {
    const next = focusNext.current
    if (!next) return
    focusNext.current = null
    if (next === 'start') {
      field.current?.focus()
      field.current?.select()
      return
    }
    const active = document.activeElement
    if (!active || active === document.body || root.current?.contains(active)) (next === 'field' ? field : pencil).current?.focus()
  })

  function start() {
    setDraft(current)
    setMessage('')
    focusNext.current = 'start'
    setPhase('editing')
  }
  function close(focus: boolean) {
    if (focus) focusNext.current = 'pencil'
    setMessage('')
    setPhase('display')
  }
  const accept = (next: string) => setText((was) => ({ value: was.value, current: next }))
  function settle(next: string, result: unknown) {
    if (phase.current !== 'saving') return
    if (typeof result === 'string' && result) {
      setMessage(result)
      focusNext.current = 'field'
      setPhase('editing')
      return
    }
    accept(next)
    close(true)
  }

  function commit(fromBlur = false) {
    if (phase.current !== 'editing' || readOnly) return
    const outcome = editOutcome(draft, current, required)
    if (outcome.kind === 'required') {
      setMessage(t('required', 'This field cannot be empty'))
      if (!fromBlur) field.current?.focus()
      return
    }
    if (outcome.kind === 'unchanged') return close(!fromBlur)
    setMessage('')
    const next = outcome.value
    const result = onSave?.(next)
    const promised = typeof (result as PromiseLike<unknown> | null | undefined)?.then === 'function'
    if (!promised && !(typeof result === 'string' && result)) {
      accept(next)
      return close(!fromBlur)
    }
    setPhase('saving')
    if (!promised) return settle(next, result)
    ;(result as PromiseLike<unknown>).then(
      (answer) => settle(next, answer),
      () => settle(next, t('failed', 'Could not save')),
    )
  }

  function cancel() {
    if (phase.current !== 'editing') return
    close(true)
    onCancel?.()
  }

  // Escape is taken only while there is an edit to cancel: otherwise the drawer or dialog around it gets the key.
  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event)
    if (event.key !== 'Escape' || phase.current !== 'editing' || readOnly || isImeKey(event.nativeEvent)) return
    event.preventDefault()
    event.stopPropagation()
    cancel()
  }

  const tag = TAGS.includes(as) ? as : 'span'
  const Tag = tag as ElementType
  const look = bemClasses(editableTextRecipe, { strong: tag === 'strong' })
  const shownMessage = (shownPhase === 'editing' && message) || error
  const invalid = shownPhase === 'editing' && Boolean(shownMessage)
  const saving = shownPhase === 'saving'

  return (
    <div {...rest} ref={root} className={cx(look.root, className)} data-state={shownPhase} aria-busy={saving ? true : undefined} onKeyDown={keyDown}>
      {shownPhase === 'display' ? (
        <div className={look.parts.view}>
          <Tag className={look.parts.text} data-empty={current === ''} data-part="text">{current || placeholder}</Tag>
          {!readOnly && (
            <button ref={pencil} type="button" className={look.parts.edit} aria-label={t('edit', 'Edit {label}').replace('{label}', label)} data-part="edit" onClick={start}>
              <svg className={look.parts.icon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M2.695 14.763l-1.262 3.154a.5.5 0 00.65.65l3.155-1.262a4 4 0 001.343-.885L17.5 5.5a2.121 2.121 0 00-3-3L3.58 13.42a4 4 0 00-.885 1.343z" />
              </svg>
            </button>
          )}
        </div>
      ) : (
        <div className={look.parts.row}>
          <input
            ref={field}
            type="text"
            className={look.parts.input}
            value={draft}
            aria-label={label}
            placeholder={placeholder || undefined}
            maxLength={maxLength > 0 ? maxLength : undefined}
            readOnly={saving}
            aria-invalid={invalid ? true : undefined}
            aria-describedby={invalid ? `${id}-error` : undefined}
            data-part="input"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              // Enter that confirms a character of an input method is not a save.
              if (!isImeKey(event.nativeEvent)) commit()
            }}
            onBlur={(event) => {
              // The window lost the focus, not the field: the visitor went to copy a word.
              if (!document.hasFocus()) return
              if (event.relatedTarget && root.current?.contains(event.relatedTarget)) return
              commit(true)
            }}
          />
          <button
            type="button"
            className={look.parts.save}
            aria-label={t('save', 'Save')}
            aria-disabled={saving ? true : undefined}
            data-part="save"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => commit()}
          >
            {saving ? (
              <svg className={look.parts.spinner} viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="10" cy="10" r="7" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
                <path d="M17 10a7 7 0 00-7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg className={look.parts.icon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" clipRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" />
              </svg>
            )}
          </button>
          <button
            type="button"
            className={look.parts.cancel}
            aria-label={t('cancel', 'Cancel')}
            aria-disabled={saving ? true : undefined}
            data-part="cancel"
            onMouseDown={(event) => event.preventDefault()}
            onClick={cancel}
          >
            <svg className={look.parts.icon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>
      )}
      {shownMessage && !saving && <p id={`${id}-error`} className={look.parts.error} role="alert" data-part="error">{shownMessage}</p>}
      {saving && <span className={look.parts.saving} role="status" data-part="saving">{t('saving', 'Saving…')}</span>}
    </div>
  )
}
