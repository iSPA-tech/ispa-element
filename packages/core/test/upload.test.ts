import { afterEach, describe, expect, it, vi } from 'vitest'
import { acceptsFile, sendFile } from '../src/index.ts'

type Handler = ((event?: unknown) => void) | null
class FakeXhr {
  static last: FakeXhr
  method = ''
  url = ''
  headers: Record<string, string> = {}
  withCredentials = false
  body: FormData | null = null
  status = 0
  responseText = ''
  aborted = false
  onload: Handler = null
  onerror: Handler = null
  onabort: Handler = null
  upload: { onprogress: Handler } = { onprogress: null }
  constructor() {
    FakeXhr.last = this
  }
  open(method: string, url: string) {
    this.method = method
    this.url = url
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value
  }
  send(body: FormData) {
    this.body = body
  }
  abort() {
    this.aborted = true
    this.onabort?.()
  }
  finish(status: number, text: string) {
    this.status = status
    this.responseText = text
    this.onload?.()
  }
}

afterEach(() => vi.unstubAllGlobals())
const file = () => new File(['hello'], 'hello.txt', { type: 'text/plain' })

describe('upload', () => {
  it('sendFile posts the file under its field name, with data, headers and credentials, and resolves with the parsed body', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    const progress: number[] = []
    const sent = sendFile({ action: '/api/upload', file: file(), name: 'file', data: { folder: 'images', id: 7 }, headers: { Authorization: 'Bearer x' }, withCredentials: true, onProgress: (p) => progress.push(p) })
    const xhr = FakeXhr.last
    expect(xhr.method).toBe('POST')
    expect(xhr.url).toBe('/api/upload')
    expect(xhr.headers).toEqual({ Authorization: 'Bearer x' })
    expect(xhr.withCredentials).toBe(true)
    expect((xhr.body!.get('file') as File).name).toBe('hello.txt')
    expect(xhr.body!.get('folder')).toBe('images')
    expect(xhr.body!.get('id')).toBe('7')
    xhr.upload.onprogress?.({ lengthComputable: true, loaded: 25, total: 100 })
    xhr.upload.onprogress?.({ lengthComputable: true, loaded: 100, total: 100 })
    xhr.finish(200, '{"status":"success","data":{"id":1}}')
    await expect(sent.promise).resolves.toEqual({ status: 200, response: { status: 'success', data: { id: 1 } } })
    expect(progress).toEqual([25, 99]) // the last percent waits for the answer
  })

  it('fileName names a Blob that has no name', () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    sendFile({ action: '/u', file: new Blob(['x']), fileName: 'photo.png' })
    expect((FakeXhr.last.body!.get('file') as File).name).toBe('photo.png')
  })

  it('a text answer stays text', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    const sent = sendFile({ action: '/u', file: file() })
    FakeXhr.last.finish(201, 'ok')
    await expect(sent.promise).resolves.toEqual({ status: 201, response: 'ok' })
  })

  it('a status outside 2xx rejects with the parsed answer', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    const sent = sendFile({ action: '/u', file: file() })
    FakeXhr.last.finish(422, '{"message":"Too big"}')
    await expect(sent.promise).rejects.toEqual({ status: 422, response: { message: 'Too big' }, message: 'Too big' })
  })

  it('a network error rejects with no status', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    const sent = sendFile({ action: '/u', file: file() })
    FakeXhr.last.onerror?.()
    await expect(sent.promise).rejects.toMatchObject({ status: 0 })
  })

  it('abort stops the request and rejects as aborted', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    const sent = sendFile({ action: '/u', file: file() })
    sent.abort()
    expect(FakeXhr.last.aborted).toBe(true)
    await expect(sent.promise).rejects.toMatchObject({ aborted: true })
  })

  it('acceptsFile reads extensions, mime types and wildcards', () => {
    const f = (name: string, type: string) => new File(['x'], name, { type })
    expect(acceptsFile(f('a.csv', 'text/csv'), '.csv,.txt')).toBe(true)
    expect(acceptsFile(f('a.XLSX', ''), '.csv, .xlsx')).toBe(true)
    expect(acceptsFile(f('a.png', 'image/png'), 'image/*')).toBe(true)
    expect(acceptsFile(f('a.pdf', 'application/pdf'), 'image/*')).toBe(false)
    expect(acceptsFile(f('a.pdf', 'application/pdf'), 'application/pdf')).toBe(true)
    expect(acceptsFile(f('a.pdf', 'application/pdf'), '')).toBe(true)
    expect(acceptsFile(f('a.doc', ''), '.csv,.txt')).toBe(false)
    expect(acceptsFile(f('a.zip', 'application/zip'), '*')).toBe(true)
    expect(acceptsFile(f('a.zip', ''), '*/*')).toBe(true)
  })
})
