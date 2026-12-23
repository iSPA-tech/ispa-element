/** Upload helpers without any framework: one request per file with progress, and the `accept` test of a file input. */

export type UploadResult = { status: number; response: unknown }
export type UploadFailure = { status: number; response?: unknown; message: string; aborted?: boolean }

export type SendOptions = {
  action: string
  file: Blob & { name?: string }
  /** The file name to send. Default: the name of `file`; a plain Blob has none, and the browser sends "blob". */
  fileName?: string
  /** The form field of the file. */
  name?: string
  /** More form fields. */
  data?: Record<string, unknown>
  headers?: Record<string, string>
  withCredentials?: boolean
  /** 0 to 99 while the file goes up: the last percent waits for the answer. */
  onProgress?: (percent: number) => void
}

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/**
 * Send `file` as multipart form data with a request that reports progress (`fetch` cannot). Resolves with the status and
 * the answer (parsed as JSON when it is JSON); rejects with `{ status, response, message }` on any other status, on a
 * network error (`status: 0`) and when aborted (`aborted: true`).
 */
export function sendFile(options: SendOptions): { promise: Promise<UploadResult>; abort: () => void } {
  const xhr = new XMLHttpRequest()
  const promise = new Promise<UploadResult>((resolve, reject) => {
    const form = new FormData()
    for (const [key, value] of Object.entries(options.data ?? {})) form.append(key, String(value))
    form.append(options.name ?? 'file', options.file, options.fileName ?? options.file.name)
    xhr.open('POST', options.action)
    for (const [key, value] of Object.entries(options.headers ?? {})) xhr.setRequestHeader(key, value)
    xhr.withCredentials = options.withCredentials === true
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) options.onProgress?.(Math.min(99, Math.round((event.loaded / event.total) * 100)))
    }
    xhr.onload = () => {
      const response = parse(xhr.responseText)
      if (xhr.status >= 200 && xhr.status < 300) resolve({ status: xhr.status, response })
      else {
        const message = typeof response === 'object' && response !== null && typeof (response as { message?: unknown }).message === 'string' ? (response as { message: string }).message : `HTTP ${xhr.status}`
        reject({ status: xhr.status, response, message } satisfies UploadFailure)
      }
    }
    xhr.onerror = () => reject({ status: 0, message: 'Network error' } satisfies UploadFailure)
    xhr.onabort = () => reject({ status: 0, message: 'Aborted', aborted: true } satisfies UploadFailure)
    xhr.send(form)
  })
  return { promise, abort: () => xhr.abort() }
}

/** Whether `file` matches an `accept` list: `.csv`, `image/*`, `application/pdf`, `*`, separated by commas. */
export function acceptsFile(file: { name: string; type: string }, accept: string): boolean {
  const rules = accept.split(',').map((r) => r.trim().toLowerCase()).filter(Boolean)
  if (!rules.length) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return rules.some((rule) => (rule === '*' || rule === '*/*' ? true : rule.startsWith('.') ? name.endsWith(rule) : rule.endsWith('/*') ? type.startsWith(rule.slice(0, -1)) : type === rule))
}
