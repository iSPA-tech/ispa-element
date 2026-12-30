'use client'

import { holdSubmit, type HeldText } from '@ispa-tech/element-core'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'

export const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Keeps the form from sending the old value while the fields show something else: a submit reads them first, and is made again once the page has the new value. */
export function useHeldSubmit(
  inputs: () => Array<HTMLInputElement | null>,
  now: Pick<HeldText, 'message' | 'typing' | 'settle' | 'focus' | 'report'> & {
    /** Nobody can enter anything: disabled or read-only. */
    off: boolean
    /** The page was given a value and has not rendered it yet. */
    unanswered: () => boolean
  },
) {
  const latest = useRef(now)
  const answered = useRef<(() => void) | null>(null)
  useBrowserLayoutEffect(() => {
    latest.current = now
    if (answered.current && !now.unanswered()) setTimeout(answered.current)
  })

  const fields = useRef(inputs)
  useEffect(() => {
    // The callback reads the refs, so the one of the first render does.
    const inputs = fields.current
    const form = inputs().find(Boolean)?.form
    // A field that the browser does not check or send, as in a disabled fieldset, takes no part.
    const out = () => latest.current.off || inputs().every((input) => !input || input.matches(':disabled'))
    if (!form) return
    return holdSubmit(form, {
      message: () => (out() ? '' : latest.current.message()),
      typing: () => !out() && latest.current.typing(),
      // The page has the new value before the form is sent, also in a hidden input that it renders.
      settle: () => flushSync(() => latest.current.settle()),
      // React cannot render at once inside an effect, and a page may set its state later (`startTransition`): the submit waits for the new value.
      // A page that does not take it gets the submit after a second.
      get rendered() {
        if (!latest.current.unanswered()) return undefined
        return () =>
          new Promise<void>((done) => {
            answered.current = done
            setTimeout(done, 1000)
          }).finally(() => (answered.current = null))
      },
      focus: () => latest.current.focus(),
      report: (reason) => latest.current.report(reason),
    })
  }, [])
}
