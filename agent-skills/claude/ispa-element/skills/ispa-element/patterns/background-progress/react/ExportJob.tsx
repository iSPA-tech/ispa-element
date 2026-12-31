// A long operation that runs on the server: progress, leaving and coming back, cancel and the result.
import { IAlert, IButton, IProgress } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Job = { state: 'running' | 'done' | 'failed' | 'cancelled'; percent: number; message?: string; url?: string }
type Props = {
  start: () => Promise<{ id: string }>
  /** `null` when the server no longer knows the job. */
  status: (id: string, signal: AbortSignal) => Promise<Job | null>
  /** The server may have finished first: the next `status` says what happened. */
  cancel: (id: string) => Promise<unknown>
  /** Where the id of the running job is kept, one per kind of job and user. */
  storageKey?: string
  interval?: number
}

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const write = (key: string, value: string | null) => {
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
  } catch {}
}

export default function ExportJob({ start, status, cancel, storageKey = 'export-job', interval = 2000 }: Props) {
  const [id, setId] = useState(() => read(storageKey))
  const [job, setJob] = useState<Job | null>(null)
  const [starting, setStarting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [lost, setLost] = useState(false)
  const [problem, setProblem] = useState('')
  /** Raised to ask at once: the effect drops the request and the timer before it. */
  const [now, setNow] = useState(0)
  const busy = useRef(false)

  const remember = (value: string | null) => {
    write(storageKey, value)
    setId(value)
  }

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    // One request at a time: the next one is planned when this one has answered.
    async function poll() {
      try {
        const answer = await status(id!, controller.signal)
        if (controller.signal.aborted) return
        setLost(false)
        setJob(answer)
        if (answer?.state === 'running') return void (timer = setTimeout(poll, interval))
        if (!answer) setProblem('The server no longer has this export.')
        setCancelling(false)
        write(storageKey, null)
        setId(null)
      } catch {
        if (controller.signal.aborted) return
        // The job goes on without this page: keep what was last known and ask again.
        setLost(true)
        timer = setTimeout(poll, interval * 2)
      }
    }
    void poll()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [id, now, status, storageKey, interval])

  async function begin() {
    if (busy.current || id) return
    busy.current = true
    setStarting(true)
    setProblem('')
    setJob(null)
    try {
      const started = await start()
      setJob({ state: 'running', percent: 0 })
      remember(started.id)
    } catch {
      setProblem('The export did not start.')
    } finally {
      busy.current = false
      setStarting(false)
    }
  }

  async function stop() {
    if (cancelling || !id) return
    setCancelling(true)
    setProblem('')
    try {
      await cancel(id)
      setNow((n) => n + 1)
    } catch {
      setCancelling(false)
      setProblem('Cancelling failed. The export is still running.')
    }
  }

  return (
    <section className="flex flex-col items-start gap-3">
      <IButton variant="primary" loading={starting || !!id} onClick={() => void begin()}>
        Export people
      </IButton>
      {problem && (
        <IAlert variant="danger" className="w-full">
          {problem}
        </IAlert>
      )}
      {id && (
        <div className="flex w-full max-w-md flex-col gap-2">
          <IProgress percent={job?.percent ?? 0} showInfo={false} aria-label="Export progress" />
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>{lost ? 'Cannot reach the server. Trying again.' : cancelling ? 'Cancelling' : `${job?.percent ?? 0}% done. You can leave this page.`}</span>
            <IButton variant="link" className="dark:hover:text-primary-ink" loading={cancelling} onClick={() => void stop()}>
              Cancel export
            </IButton>
          </div>
        </div>
      )}
      <div role="status" className="text-sm">
        {job?.state === 'done' && (
          <p>
            Export ready.{' '}
            {job.url && (
              <a href={job.url} className="text-primary-ink underline">
                Download
              </a>
            )}
          </p>
        )}
        {job?.state === 'cancelled' && <p>Export cancelled. Nothing was written.</p>}
        {job?.state === 'failed' && <p>Export failed. {job.message}</p>}
      </div>
    </section>
  )
}
