// Choose files, send them with progress, and refuse what the server would refuse before sending it. React has no upload
// component, so the file input is the browser's own.
import { IAlert, IButton, IProgress } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'

type Send = (file: File, progress: (percent: number) => void, signal: AbortSignal) => Promise<unknown>
type Item = { uid: string; file: File; status: 'uploading' | 'done' | 'error'; percent: number }
type Props = {
  /** The upload address, when there is no `send`. */
  action?: string
  /** Your own client sends each file, with your headers. */
  send?: Send
  maxMegabytes?: number
  maxFiles?: number
}

const TYPES = ['.png', '.jpg', '.jpeg', '.pdf']

/** `fetch` reports no upload progress. */
const post =
  (action: string): Send =>
  (file, progress, signal) =>
    new Promise((resolve, reject) => {
      const request = new XMLHttpRequest()
      request.open('POST', action)
      request.upload.onprogress = (event) => event.lengthComputable && progress(Math.round((event.loaded / event.total) * 100))
      request.onload = () => (request.status < 300 ? resolve(request.response) : reject(new Error(String(request.status))))
      request.onerror = request.onabort = () => reject(new Error('not sent'))
      signal.addEventListener('abort', () => request.abort())
      const body = new FormData()
      body.append('file', file)
      request.send(body)
    })

export default function FileUploadList({ action = '', send, maxMegabytes = 2, maxFiles = 3 }: Props) {
  const [items, setItems] = useState<Item[]>([])
  const [refused, setRefused] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const choose = useRef<HTMLButtonElement>(null)
  const running = useRef(new Map<string, AbortController>())
  const counter = useRef(0)

  useEffect(() => {
    const all = running.current
    return () => all.forEach((controller) => controller.abort())
  }, [])

  const patch = (uid: string, changes: Partial<Item>) => setItems((list) => list.map((item) => (item.uid === uid ? { ...item, ...changes } : item)))

  function upload({ uid, file }: Item) {
    if (running.current.has(uid)) return
    const controller = new AbortController()
    running.current.set(uid, controller)
    patch(uid, { status: 'uploading', percent: 0 })
    ;(send ?? post(action))(file, (percent) => patch(uid, { percent }), controller.signal)
      .then(
        () => patch(uid, { status: 'done', percent: 100 }),
        () => !controller.signal.aborted && patch(uid, { status: 'error' }),
      )
      .finally(() => running.current.delete(uid))
  }

  /** A convenience for the person, not a protection: the server checks the size and the type again. */
  function picked(event: ChangeEvent<HTMLInputElement>) {
    const chosen = [...(event.target.files ?? [])]
    event.target.value = '' // the same file can be chosen again
    const problems: string[] = []
    let room = maxFiles - items.length
    const added: Item[] = []
    for (const file of chosen) {
      if (!TYPES.some((type) => file.name.toLowerCase().endsWith(type))) problems.push(`${file.name}: this file type is not accepted.`)
      else if (file.size > maxMegabytes * 1024 * 1024) problems.push(`${file.name} is larger than ${maxMegabytes} MB and was not added.`)
      else if (room <= 0) problems.push(`${file.name}: not added, the limit is ${maxFiles} files.`)
      else {
        room--
        added.push({ uid: `file-${++counter.current}`, file, status: 'uploading', percent: 0 })
      }
    }
    setRefused(problems.join(' '))
    setItems((list) => [...list, ...added])
    added.forEach(upload)
  }

  function remove(uid: string) {
    running.current.get(uid)?.abort()
    setItems((list) => list.filter((item) => item.uid !== uid))
    choose.current?.focus()
  }

  const uploading = items.some((item) => item.status === 'uploading')
  const words = { uploading: 'Uploading', done: 'Uploaded', error: 'Not uploaded' }

  return (
    <section className="flex flex-col gap-3">
      <p id="upload-help" className="text-sm text-ink-muted">
        PNG, JPEG or PDF, up to {maxMegabytes} MB each, {maxFiles} files.
      </p>
      <input ref={input} type="file" multiple accept={TYPES.join(',')} hidden onChange={picked} />
      <IButton ref={choose} className="self-start" aria-describedby="upload-help" onClick={() => input.current?.click()}>
        Choose files
      </IButton>
      {items.length > 0 && (
        <ul className="flex max-w-md flex-col divide-y divide-border">
          {items.map((item) => (
            <li key={item.uid} className="flex flex-col gap-1 py-2 text-sm">
              <div className="flex items-center gap-3">
                <span className="min-w-0 flex-1 wrap-break-word">{item.file.name}</span>
                <span className={item.status === 'error' ? 'text-danger-ink' : 'text-ink-muted'}>{words[item.status]}</span>
                {item.status === 'error' && (
                  <IButton variant="link" className="dark:hover:text-primary-ink" aria-label={`Retry ${item.file.name}`} onClick={() => upload(item)}>
                    Retry
                  </IButton>
                )}
                <IButton variant="link" className="dark:hover:text-primary-ink" aria-label={`Remove ${item.file.name}`} onClick={() => remove(item.uid)}>
                  Remove
                </IButton>
              </div>
              {item.status === 'uploading' && <IProgress percent={item.percent} showInfo={false} aria-label={`Progress of ${item.file.name}`} />}
            </li>
          ))}
        </ul>
      )}
      {refused && <IAlert variant="danger">{refused}</IAlert>}
      <p role="status" className="text-sm text-ink-muted">
        {uploading ? 'Uploading. Keep this page open.' : `${items.filter((item) => item.status === 'done').length} uploaded`}
      </p>
    </section>
  )
}
