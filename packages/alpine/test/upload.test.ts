import Alpine from 'alpinejs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ispaUpload } from '../src/upload.ts'
import { flush, mount } from './alpine.ts'

// The coordinator registers `ispaUpload` in the plugin; the test does it itself, before the first mount starts Alpine.
Alpine.data('ispaUpload', ispaUpload)

type Handler = ((event?: unknown) => void) | null
class FakeXhr {
  static all: FakeXhr[] = []
  static get last() {
    return FakeXhr.all[FakeXhr.all.length - 1]!
  }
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
    FakeXhr.all.push(this)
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
  progress(loaded: number) {
    this.upload.onprogress?.({ lengthComputable: true, loaded, total: 100 })
  }
  finish(status: number, text: string) {
    this.status = status
    this.responseText = text
    this.onload?.()
  }
}

beforeEach(() => {
  FakeXhr.all = []
  vi.stubGlobal('XMLHttpRequest', FakeXhr)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  document.head.innerHTML = ''
})

const attr = (cfg: Record<string, unknown>) =>
  JSON.stringify({ action: '/api/upload', name: 'docs', data: { folder: 'docs' }, headers: {}, withCredentials: false, csrf: null, accept: '', multiple: true, maxCount: null, listType: 'text', showUploadList: true, disabled: false, dragger: false, files: [], ...cfg }).replace(/"/g, '&quot;')

/** The markup of `upload.blade.php` in its server state. */
const markup = (cfg: Record<string, unknown> = {}) => `
  <div x-data="ispaUpload(${attr(cfg)})">
    <input type="file" name="docs[]" multiple data-part="input" aria-label="Files" />
    ${cfg.dragger ? '<div role="button" tabindex="0" data-part="zone" hidden>Drop here</div>' : '<span data-part="trigger" hidden><button type="button">Select</button></span>'}
    <ul data-part="list" hidden></ul>
    <span data-part="inputs"></span>
    <div role="status" aria-live="polite" data-part="live"></div>
    <div role="alert" data-part="alert"></div>
    <p role="alert" data-part="error"></p>${cfg.showUploadList === false ? '<button type="button" data-part="cancel" hidden>Cancel the upload</button>' : ''}
    <template data-part="file-template">
      <li data-part="file">
        <span data-part="thumbnail" hidden></span>
        <span data-part="name"></span>
        <div role="progressbar" aria-valuemin="0" aria-valuemax="100" data-part="progress" hidden><div></div></div>
        <div data-part="status" hidden></div>
        <svg data-part="check" hidden></svg>
        <button type="button" data-part="remove"></button>
      </li>
    </template>
  </div>`

const png = (name: string) => new File(['x'], name, { type: 'image/png' })
const pick = async (root: HTMLElement, ...files: File[]) => {
  const input = root.querySelector<HTMLInputElement>('input[type="file"]')!
  Object.defineProperty(input, 'files', { value: files, configurable: true })
  input.dispatchEvent(new Event('change', { bubbles: true }))
  await flush()
}
const files = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>('[data-part="list"] > [data-part="file"]'))
const posted = (root: Element) => Array.from(root.querySelectorAll<HTMLInputElement>('[data-part="inputs"] input')).map((i) => `${i.name}=${i.value}`)
const live = (root: Element) => root.querySelector('[data-part="live"]')!.textContent
const alert = (root: Element) => root.querySelector('[data-part="alert"]')!.textContent

describe('ispaUpload', () => {
  it('Alpine takes over the rows the server drew: no row twice', async () => {
    const server = '<li data-part="file" data-status="done"><span data-part="name">old.pdf</span></li>'
    const html = markup({ files: [{ uid: 'a', name: 'old.pdf', status: 'done', value: 'old.pdf' }] }).replace('<ul data-part="list" hidden></ul>', `<ul data-part="list">${server}</ul>`)
    const host = await mount(html)
    const root = host.firstElementChild as HTMLElement
    expect(files(root)).toHaveLength(1)
    expect(files(root)[0]!.textContent).toContain('old.pdf')
  })

  it('a form reset brings back the files the server gave: a new file leaves the list, its upload stops, a removed one returns', async () => {
    const host = await mount(`<form>${markup({ files: [{ name: 'old.pdf', value: 'old.pdf' }] })}</form>`)
    const root = host.querySelector<HTMLElement>('[x-data]')!
    await pick(root, png('done.png'), png('going.png'))
    FakeXhr.all[0]!.finish(200, '{"path":"done.png"}')
    await flush()
    files(root)[0]!.querySelector('button')!.click()
    expect(posted(root)).toEqual(['docs[]=done.png'])
    host.querySelector('form')!.reset()
    await flush()
    expect(files(root).map((row) => row.querySelector('[data-part="name"]')!.textContent)).toEqual(['old.pdf'])
    expect(posted(root)).toEqual(['docs[]=old.pdf'])
    expect(FakeXhr.all[1]!.aborted).toBe(true)
  })

  it('upload progress announces start, steps and done; failure goes to role=alert', async () => {
    document.head.innerHTML = '<meta name="csrf-token" content="tok123">'
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('input[type="file"]')!
    const changes: string[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail.file.status ?? 'none'))

    // Alpine takes over: the trigger shows, the input hides and stops posting its (emptied) files.
    expect(root.querySelector<HTMLElement>('[data-part="trigger"]')!.hidden).toBe(false)
    expect(input.hidden).toBe(true)
    expect(input.hasAttribute('name')).toBe(false)
    const open = vi.spyOn(input, 'click')
    root.querySelector('button')!.click()
    expect(open).toHaveBeenCalledOnce()

    // A chosen file goes up at once, with the CSRF header and the data.
    await pick(root, png('a.png'))
    const xhr = FakeXhr.last
    expect(xhr.url).toBe('/api/upload')
    expect(xhr.headers['X-CSRF-TOKEN']).toBe('tok123')
    expect((xhr.body!.get('docs') as File).name).toBe('a.png')
    expect(xhr.body!.get('folder')).toBe('docs')
    const [row] = files(root)
    expect(row!.dataset.status).toBe('uploading')
    expect(row!.querySelector('[data-part="name"]')!.textContent).toBe('a.png')
    const bar = row!.querySelector<HTMLElement>('[role="progressbar"]')!
    expect(bar.hidden).toBe(false)
    expect(bar.getAttribute('aria-valuenow')).toBe('0')
    expect(bar.getAttribute('aria-label')).toBe('a.png')
    expect(live(root)).toBe('a.png: uploading')

    // Steps of 25%: 10% says nothing new, 30% and 60% do.
    xhr.progress(10)
    expect(live(root)).toBe('a.png: uploading')
    xhr.progress(30)
    expect(live(root)).toBe('a.png: 25%')
    expect(bar.getAttribute('aria-valuenow')).toBe('30')
    // The fill slides back by the part not done (translate only, as i-progress).
    expect(bar.querySelector<HTMLElement>('div')!.style.getPropertyValue('--upload-gap')).toBe('70%')
    xhr.progress(60)
    expect(live(root)).toBe('a.png: 50%')
    xhr.finish(200, JSON.stringify({ status: 'success', data: { id: 7 } }))
    await flush()
    expect(live(root)).toBe('a.png: uploaded')
    expect(files(root)[0]!.dataset.status).toBe('done')
    expect(files(root)[0]!.querySelector<HTMLElement>('[data-part="progress"]')!.hidden).toBe(true)
    expect(files(root)[0]!.querySelector('[data-part="check"]')!.hasAttribute('hidden')).toBe(false)
    expect(posted(root)).toEqual(['docs[]=7']) // the answer of the server posts with the form
    expect(alert(root)).toBe('')

    // A failure: the reason on the row and in the alert region; the file can be removed.
    await pick(root, png('b.png'))
    FakeXhr.last.finish(500, JSON.stringify({ message: 'Too big' }))
    await flush()
    const failed = files(root)[1]!
    expect(failed.dataset.status).toBe('error')
    expect(failed.querySelector<HTMLElement>('[data-part="status"]')!.textContent).toBe('Too big')
    expect(failed.querySelector<HTMLElement>('[data-part="status"]')!.hidden).toBe(false)
    expect(alert(root)).toBe('b.png: upload failed, Too big')
    expect(posted(root)).toEqual(['docs[]=7'])
    const removeLabel = failed.querySelector('[data-part="remove"]')!.getAttribute('aria-label')
    expect(removeLabel).toBe('Remove b.png')
    failed.querySelector<HTMLElement>('[data-part="remove"]')!.click()
    await flush()
    expect(files(root)).toHaveLength(1)
    // Removing a finished file drops what it posts.
    files(root)[0]!.querySelector<HTMLElement>('[data-part="remove"]')!.click()
    await flush()
    expect(files(root)).toHaveLength(0)
    expect(posted(root)).toEqual([])
    expect(changes).toEqual(['uploading', 'uploading', 'uploading', 'uploading', 'done', 'uploading', 'error', 'removed', 'removed'])
  })

  it('a network error reads as a failure and removing a file that goes up aborts it', async () => {
    const host = await mount(markup({ csrf: 'given' }))
    const root = host.firstElementChild as HTMLElement
    await pick(root, png('c.png'))
    expect(FakeXhr.last.headers['X-CSRF-TOKEN']).toBe('given')
    files(root)[0]!.querySelector<HTMLElement>('[data-part="remove"]')!.click()
    await flush()
    expect(FakeXhr.last.aborted).toBe(true)
    expect(files(root)).toHaveLength(0)
    expect(alert(root)).toBe('') // an abort is not an error

    await pick(root, png('d.png'))
    FakeXhr.last.onerror?.()
    await flush()
    expect(alert(root)).toBe('d.png: upload failed, Network error')
  })

  it('accept and maxCount filter what goes up, and the strings come from the page', async () => {
    document.head.innerHTML = '<script type="application/json" data-ispa-strings>{"upload.uploading":":name: đang tải lên","upload.done":":name: đã tải lên"}</script>'
    const host = await mount(markup({ accept: '.png', maxCount: 1, multiple: false }))
    const root = host.firstElementChild as HTMLElement
    const rejected: string[][] = []
    root.addEventListener('reject', (event) => rejected.push((event as CustomEvent<{ files: File[] }>).detail.files.map((f) => f.name)))
    await pick(root, new File(['x'], 'doc.pdf', { type: 'application/pdf' }))
    expect(files(root)).toHaveLength(0)
    expect(FakeXhr.all).toHaveLength(0)
    expect(rejected).toEqual([['doc.pdf']])
    await pick(root, png('one.png'))
    expect(live(root)).toBe('one.png: đang tải lên')
    FakeXhr.last.finish(200, JSON.stringify({ path: 'uploads/one.png' }))
    await flush()
    expect(live(root)).toBe('one.png: đã tải lên')
    expect(posted(root)).toEqual(['docs[]=uploads/one.png'])
    // One file replaces the one before, and aborts it when it still goes up.
    await pick(root, png('two.png'))
    expect(files(root).map((f) => f.querySelector('[data-part="name"]')!.textContent)).toEqual(['two.png'])
    expect(posted(root)).toEqual([])
  })

  it('files that exist already are listed with their posts; the drop zone opens the dialog from the keyboard', async () => {
    const existing = [
      { name: 'brochure.pdf', url: '/files/brochure.pdf', value: 'brochure.pdf', status: 'done', message: null },
      { name: 'huge.png', url: null, value: null, status: 'error', message: 'File is too large' },
    ]
    const host = await mount(markup({ dragger: true, files: existing }))
    const root = host.firstElementChild as HTMLElement
    expect(files(root)).toHaveLength(2)
    expect(files(root)[0]!.querySelector('a')!.getAttribute('href')).toBe('/files/brochure.pdf')
    expect(files(root)[1]!.querySelector('[data-part="status"]')!.textContent).toBe('File is too large')
    expect(posted(root)).toEqual(['docs[]=brochure.pdf'])
    expect(root.querySelector<HTMLElement>('[data-part="list"]')!.hidden).toBe(false)

    const zone = root.querySelector<HTMLElement>('[data-part="zone"]')!
    expect(zone.hidden).toBe(false)
    const open = vi.spyOn(root.querySelector('input')!, 'click')
    zone.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    zone.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    expect(open).toHaveBeenCalledTimes(2)

    // A drop adds the files, and the zone marks itself while files are over it.
    zone.dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }))
    expect(zone.dataset.dragging).toBe('true')
    const drop = new Event('drop', { bubbles: true, cancelable: true })
    Object.defineProperty(drop, 'dataTransfer', { value: { files: [png('dropped.png')] } })
    zone.dispatchEvent(drop)
    await flush()
    expect(zone.dataset.dragging).toBeUndefined()
    expect(FakeXhr.all).toHaveLength(1)
    expect(files(root)).toHaveLength(3)
  })

  it('without an action the files stay in the input and are listed', async () => {
    const host = await mount(markup({ action: '' }))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('input[type="file"]')!
    await pick(root, png('local.png'))
    expect(FakeXhr.all).toHaveLength(0)
    expect(files(root).map((f) => f.querySelector('[data-part="name"]')!.textContent)).toEqual(['local.png'])
    expect(input.getAttribute('name')).toBe('docs[]') // the form posts the file itself
    expect(posted(root)).toEqual([])
  })

  describe('without an action the input posts what the list shows', () => {
    class FakeTransfer {
      files: File[] = []
      items = { add: (file: File) => this.files.push(file) }
    }
    const setup = async (cfg: Record<string, unknown> = {}) => {
      vi.stubGlobal('DataTransfer', FakeTransfer)
      const host = await mount(markup({ action: '', dragger: true, ...cfg }))
      const root = host.firstElementChild as HTMLElement
      const input = root.querySelector<HTMLInputElement>('input[type="file"]')!
      Object.defineProperty(input, 'files', { value: [], writable: true, configurable: true })
      const dropFiles = async (...list: File[]) => {
        const event = new Event('drop', { bubbles: true, cancelable: true })
        Object.defineProperty(event, 'dataTransfer', { value: { files: list } })
        root.querySelector('[data-part="zone"]')!.dispatchEvent(event)
        await flush()
      }
      const names = () => [...input.files!].map((f) => f.name)
      const listed = () => files(root).map((f) => f.querySelector('[data-part="name"]')!.textContent)
      const choose = async (...list: File[]) => {
        input.files = list as unknown as FileList
        input.dispatchEvent(new Event('change', { bubbles: true }))
        await flush()
      }
      return { root, dropFiles, names, listed, choose }
    }

    it('dropped files join the files of the input, and a removed file leaves it', async () => {
      const { root, dropFiles, names, listed, choose } = await setup()
      await choose(png('one.png'))
      await dropFiles(png('two.png'), png('three.png'))
      expect(names()).toEqual(['one.png', 'two.png', 'three.png'])
      expect(listed()).toEqual(names())
      files(root)[1]!.querySelector<HTMLElement>('[data-part="remove"]')!.click()
      await flush()
      expect(names()).toEqual(['one.png', 'three.png'])
      // The dialog replaces the files, as the native input does.
      await choose(png('four.png'))
      expect(names()).toEqual(['four.png'])
      expect(listed()).toEqual(['four.png'])
    })

    it('a file refused by accept or left out by maxCount is not posted', async () => {
      const { names, choose } = await setup({ accept: 'image/*', maxCount: 2 })
      await choose(new File(['x'], 'doc.pdf', { type: 'application/pdf' }), png('a.png'), png('b.png'), png('c.png'))
      expect(names()).toEqual(['a.png', 'b.png'])
    })

    it('a drop takes one file, in place of the one before, when several are not allowed', async () => {
      const { dropFiles, names } = await setup({ multiple: false })
      await dropFiles(png('a.png'), png('b.png'))
      expect(names()).toEqual(['a.png'])
      await dropFiles(png('c.png'))
      expect(names()).toEqual(['c.png'])
    })
  })

  describe('a form that is sent while a file goes up', () => {
    const setup = async (attributes = '', extra = '', cfg: Record<string, unknown> = {}, around = (upload: string) => upload) => {
      const host = await mount(`<form ${attributes}><button>Save</button>${extra}${around(markup(cfg))}</form>`)
      const form = host.querySelector('form')!
      const root = host.querySelector<HTMLElement>('[x-data^="ispaUpload"]')!
      const sent = vi.fn((event: Event) => event.preventDefault())
      form.addEventListener('submit', sent)
      return { form, root, sent, save: form.querySelector('button')!, error: () => root.querySelector('[data-part="error"]')!.textContent }
    }
    const wait = (names: string) => `Still uploading: ${names}. Wait until the upload is finished, or remove the file.`

    it.each(['', 'novalidate'])('is refused with the reason, and opens when the upload ends (form %s)', async (attributes) => {
      const f = await setup(attributes)
      await pick(f.root, png('a.png'), png('b.png'))
      expect(f.error()).toBe('')
      f.save.click()
      expect(f.sent).not.toHaveBeenCalled()
      expect(f.error()).toBe(wait('a.png, b.png'))
      expect(document.activeElement).toBe(f.root.querySelector('[data-part="trigger"] button'))
      FakeXhr.all[0]!.finish(200, '{"path":"a"}')
      await flush()
      expect(f.error()).toBe(wait('b.png'))
      f.form.requestSubmit()
      expect(f.sent).not.toHaveBeenCalled()
      FakeXhr.all[1]!.finish(200, '{"path":"b"}')
      await flush()
      expect(f.error()).toBe('')
      f.save.click()
      expect(f.sent).toHaveBeenCalledTimes(1)
      expect(posted(f.root)).toEqual(['docs[]=a', 'docs[]=b'])
    })

    it('opens when the file is removed, and when its upload failed: the failure stays in the list', async () => {
      const f = await setup()
      await pick(f.root, png('a.png'), png('b.png'))
      files(f.root)[0]!.querySelector('button')!.click()
      await flush()
      f.save.click()
      expect(f.error()).toBe(wait('b.png'))
      FakeXhr.all[1]!.finish(500, '')
      await flush()
      expect(f.error()).toBe('')
      f.save.click()
      expect(f.sent).toHaveBeenCalledTimes(1)
      expect(files(f.root).map((row) => row.dataset.status)).toEqual(['error'])
      expect(posted(f.root)).toEqual([])
    })

    it('without a list the line has a button that cancels the uploads', async () => {
      const f = await setup('', '', { showUploadList: false, files: [{ name: 'old.pdf', value: 'old.pdf', status: 'done' }] })
      const cancel = f.root.querySelector<HTMLButtonElement>('[data-part="cancel"]')!
      await pick(f.root, png('a.png'), png('b.png'))
      expect(cancel.hidden).toBe(true)
      f.save.click()
      expect(cancel.hidden).toBe(false)
      cancel.focus()
      cancel.click()
      await flush()
      expect(FakeXhr.all.map((xhr) => xhr.aborted)).toEqual([true, true])
      expect([f.error(), cancel.hidden]).toEqual(['', true])
      expect(document.activeElement).toBe(f.root.querySelector('[data-part="trigger"] button'))
      f.save.click()
      expect(f.sent).toHaveBeenCalledTimes(1)
      expect(posted(f.root)).toEqual(['docs[]=old.pdf'])
    })

    it('in a tab that is not shown opens that tab, so the reason can be read', async () => {
      const tab = (key: string) => `<button type="button" role="tab" data-key="${key}" aria-controls="p-${key}">${key}</button>`
      const f = await setup('', '', {}, (upload) => `<div x-data="ispaTabs({ value: 'a' })"><div role="tablist">${tab('a')}${tab('b')}</div><div role="tabpanel" id="p-a">A</div><div role="tabpanel" id="p-b" hidden>${upload}</div></div>`)
      await pick(f.root, png('a.png'))
      f.save.click()
      await flush()
      expect(document.querySelector<HTMLElement>('#p-b')!.hidden).toBe(false)
      expect(document.activeElement).toBe(f.root.querySelector('[data-part="trigger"] button'))
    })

    it('a published view without the line shows the reason in its alert region, and keeps a failure that is told there', async () => {
      const f = await setup()
      f.root.querySelector('[data-part="error"]')!.remove()
      const region = f.root.querySelector('[data-part="alert"]')!
      region.className = 'sr-only'
      await pick(f.root, png('a.png'), png('b.png'))
      f.save.click()
      expect([region.textContent, region.className]).toEqual([wait('a.png, b.png'), ''])
      FakeXhr.all[0]!.finish(500, '')
      await flush()
      const failure = region.textContent
      expect(failure).toContain('a.png: upload failed')
      FakeXhr.all[1]!.finish(200, '{"path":"b"}')
      await flush()
      expect([region.textContent, region.className]).toEqual([failure, 'sr-only'])
    })

    it('goes with a button that has formnovalidate, and is not held by the upload of another form', async () => {
      const f = await setup('novalidate', '<button formnovalidate>Draft</button>')
      const other = document.createElement('form')
      const sent = vi.fn((event: Event) => event.preventDefault())
      other.addEventListener('submit', sent)
      document.body.append(other)
      await pick(f.root, png('a.png'))
      other.requestSubmit()
      expect(sent).toHaveBeenCalledTimes(1)
      f.form.requestSubmit(f.form.querySelector<HTMLButtonElement>('[formnovalidate]')!)
      expect(f.sent).toHaveBeenCalledTimes(1)
    })

    it('a page that only asks whether the form is valid does not move the focus', async () => {
      const f = await setup('', '<input name="title">')
      await pick(f.root, png('a.png'))
      const title = f.form.querySelector<HTMLInputElement>('[name="title"]')!
      title.focus()
      expect(f.form.checkValidity()).toBe(false)
      expect(document.activeElement).toBe(title)
    })

    it('send-once does not lock after the refusal', async () => {
      const f = await setup('data-send-once')
      await pick(f.root, png('a.png'))
      f.form.noValidate = true
      f.save.click()
      f.form.requestSubmit()
      FakeXhr.last.finish(200, '{"path":"a"}')
      await flush()
      expect(f.form.hasAttribute('data-sending')).toBe(false)
      f.save.click()
      expect(f.sent).toHaveBeenCalledTimes(1)
    })
  })

  it('a file whose address would run code is listed without a link', async () => {
    const host = await mount(markup({ files: [{ name: 'x.pdf', url: 'javascript:alert(1)', value: 'x', status: 'done', message: null }] }))
    expect(host.querySelector('[data-part="file"] a')).toBeNull()
  })
})
