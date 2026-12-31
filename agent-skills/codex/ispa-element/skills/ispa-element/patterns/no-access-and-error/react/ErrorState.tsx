// The page for "not allowed", "not there" and "the server failed": what happened, and what the person can do now.
import { IButton } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

const texts = {
  403: { title: 'You do not have access', text: 'Your account may not open this page. Ask an administrator if you need it.' },
  404: { title: 'Page not found', text: 'The address may be wrong, or the page was removed.' },
  500: { title: 'Something went wrong', text: 'The server failed. Your last change may not be saved.' },
} as const

type Props = {
  status: 403 | 404 | 500
  /** The page that always works. */
  home: string
  /** Given for a request that can be repeated. */
  retry?: () => Promise<unknown>
  /** What the server calls this failure, to quote to support. */
  reference?: string
}

export default function ErrorState({ status, home, retry, reference }: Props) {
  const page = texts[status]
  const heading = useRef<HTMLHeadingElement>(null)
  const running = useRef(false)
  const [busy, setBusy] = useState(false)
  const [stillFails, setStillFails] = useState(false)
  useEffect(() => heading.current?.focus(), [])

  async function again() {
    if (running.current) return
    running.current = true
    setBusy(true)
    setStillFails(false)
    try {
      await retry?.()
    } catch {
      setStillFails(true)
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto flex max-w-md flex-col items-start gap-3 py-10">
      <p className="text-sm font-semibold text-ink-muted">Error {status}</p>
      <h1 ref={heading} tabIndex={-1} className="rounded-md text-xl font-semibold">
        {page.title}
      </h1>
      <p className="text-sm text-ink-muted">{page.text}</p>
      {reference && (
        <p className="text-sm text-ink-muted">
          Reference: <code className="break-all">{reference}</code>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {retry && (
          <IButton variant="primary" loading={busy} onClick={() => void again()}>
            Try again
          </IButton>
        )}
        <IButton href={home} variant={retry ? 'default' : 'primary'}>
          Back to home
        </IButton>
      </div>
      <p role="status" className="text-sm text-ink-muted">
        {stillFails ? 'It still does not work. Try again later.' : ''}
      </p>
    </section>
  )
}
