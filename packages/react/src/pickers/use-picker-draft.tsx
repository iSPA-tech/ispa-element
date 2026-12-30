'use client'

// The draft of a picker in React: text and choices that are not the value yet, what a form is told about them, and the reason under the field.
import { afterPress, bemClasses, createPickerDraft, focusRefused, holdSubmit, markRefused, pickerRecipe, type PickerDraftOptions, type PickerDraftState } from '@ispa-tech/element-core'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export interface PickerDraftProps extends Omit<PickerDraftOptions, 'isOpen' | 'changed'> {
  inputs: () => Array<HTMLInputElement | null>
  /** Nobody can enter anything: disabled or read-only. */
  off: boolean
  onTextError?: (message: string) => void
  /** The id of the reason under the field. */
  errorId: string
  /** A reason that is not about a draft: a value of the page whose end is before its start. */
  also?: (shown: ReturnType<PickerDraftOptions['value']>) => string
}

export function usePickerDraft({ inputs, off, onTextError, errorId, also, ...options }: PickerDraftProps) {
  const [, setVersion] = useState(0)
  const box = useRef<PickerDraftState | null>(null)
  // Handlers that run one after another must see that it was just closed, before the next render.
  const openNow = useRef(false)
  const changed = () => setVersion((n) => n + 1)
  const draft = createPickerDraft({ ...options, isOpen: () => openNow.current, changed }, box)
  const problems = off ? ['', ''] : draft.problems()
  const message = problems.find(Boolean) ?? ''

  const latest = useRef({ draft, message, off, onTextError })
  const answered = useRef<(() => void) | null>(null)
  useBrowserLayoutEffect(() => {
    draft.sync()
    if (answered.current && !draft.unanswered()) setTimeout(answered.current)
    latest.current = { draft, message, off, onTextError }
    markRefused(inputs(), problems)
  })

  // The field shows the value that is sent when the page disables the picker.
  useEffect(() => {
    if (off && latest.current.draft.ahead()) latest.current.draft.cancel()
  }, [off])

  const told = useRef('')
  useEffect(() => {
    if (told.current === message) return
    told.current = message
    latest.current.onTextError?.(message)
  }, [message])

  const fields = useRef(inputs)
  useEffect(() => {
    // The callback reads the refs, so the one of the first render does.
    const inputs = fields.current
    const form = inputs().find(Boolean)?.form
    const listening = new AbortController()
    // A field that the browser does not check or send, as in a disabled fieldset, takes no part.
    const out = () => latest.current.off || inputs().every((input) => !input || input.matches(':disabled'))
    const leave = form && holdSubmit(form, {
      message: () => (out() ? '' : latest.current.draft.message()),
      typing: () => !out() && latest.current.draft.ahead(),
      // The page has the new value before the form is sent, also in a hidden input that it renders.
      settle: () => flushSync(() => latest.current.draft.submit()),
      // React cannot render at once inside an effect, and a page may set its state later (`startTransition`): the submit waits for the new value.
      // A page that does not take it gets the submit after a second.
      get rendered() {
        if (!latest.current.draft.unanswered()) return undefined
        return () =>
          new Promise<void>((done) => {
            answered.current = done
            setTimeout(done, 1000)
          }).finally(() => (answered.current = null))
      },
      focus: () => focusRefused(inputs(), latest.current.draft.problems()),
      report: (reason) => latest.current.onTextError?.(reason),
    })
    // The browser puts its own text into the fields after this event.
    form?.addEventListener('reset', () => setTimeout(() => latest.current.draft.cancel()), { signal: listening.signal })
    return () => {
      leave?.()
      listening.abort()
      if (!told.current) return
      told.current = ''
      latest.current.onTextError?.('')
    }
  }, [])

  // The reason moves what is under the field, so it waits until the press that caused it has ended.
  const reason = message || (also?.(draft.shown()) ?? '')
  const [note, setNote] = useState(reason)
  useEffect(() => {
    if (reason) return afterPress(() => setNote(reason))
    setNote('')
  }, [reason])

  return {
    ...draft,
    problems,
    isOpen: openNow.current,
    openNow,
    /** False when it is so already. */
    setOpen(next: boolean): boolean {
      if (next === openNow.current) return false
      if (next) draft.open()
      openNow.current = next
      changed()
      return true
    },
    invalid: reason !== '',
    shell: {
      noted: note !== '',
      note: (
        <span id={errorId} className={note ? bemClasses(pickerRecipe).parts.error : undefined} aria-live="polite" data-part="error">
          {note}
        </span>
      ),
    },
    /** What a field says about its own text. */
    aria(end: 0 | 1, describedBy: string | undefined, wrong = problems[end] !== '') {
      return wrong ? { 'aria-invalid': true as const, 'aria-describedby': [describedBy, errorId].filter(Boolean).join(' ') } : {}
    },
  }
}
