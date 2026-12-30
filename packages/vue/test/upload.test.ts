import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reactive, ref } from 'vue'
import { IForm, IFormItem, IUpload, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

type Handler = ((event?: unknown) => void) | null
class FakeXhr {
  static all: FakeXhr[] = []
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
  open(_method: string, url: string) {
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
  progress(loaded: number, total = 100) {
    this.upload.onprogress?.({ lengthComputable: true, loaded, total })
  }
  finish(status: number, text: string) {
    this.status = status
    this.responseText = text
    this.onload?.()
  }
}
const xhr = (n = 0) => FakeXhr.all[n]!

const wrappers: Array<{ unmount(): void }> = []
function mountWith(template: string, state: Record<string, unknown> = {}) {
  const w = mount({ components: { IUpload }, setup: () => state, template }, { attachTo: document.body, global: { plugins: [IspaElement] } })
  wrappers.push(w)
  return w
}
type W = ReturnType<typeof mountWith>
const input = (w: W) => w.get<HTMLInputElement>('input[type="file"]')
const choose = async (w: W, ...files: File[]) => {
  Object.defineProperty(input(w).element, 'files', { value: files, configurable: true })
  await input(w).trigger('change')
  await flushPromises()
}
const file = (name = 'a.txt', type = 'text/plain') => new File(['hello'], name, { type })
const component = (w: W) => w.findComponent(IUpload)
const changes = (w: W) => (component(w).emitted('change') ?? []).map((e) => e[0] as { file: Record<string, unknown>; fileList: Array<Record<string, unknown>> })
const drop = async (el: Element, files: File[]) => {
  const event = new Event('drop', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'dataTransfer', { value: { files } })
  el.dispatchEvent(event)
  await flushPromises()
}

afterEach(() => {
  FakeXhr.all = []
  for (const w of wrappers.splice(0)) w.unmount()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})
const stub = () => vi.stubGlobal('XMLHttpRequest', FakeXhr)

describe('IUpload', () => {
  it('matches its contract', () => expectContract(IUpload, 'upload'))

  it('a click on the button in the slot opens the file dialog', async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    const w = mountWith('<IUpload action="/u"><button type="button" id="pick">Pick</button></IUpload>')
    await w.get('#pick').trigger('click')
    expect(click).toHaveBeenCalledTimes(1)
    expect(input(w).attributes('hidden')).toBeDefined()
    expect(input(w).attributes('tabindex')).toBe('-1')
  })

  it('sends a chosen file with its data, headers and name, and follows progress to done', async () => {
    stub()
    const list = ref<Array<Record<string, unknown>>>([])
    const w = mountWith(
      '<IUpload v-model:file-list="list" action="/api/upload" name="doc" :data="(f) => ({ folder: f.name })" :headers="{ Authorization: \'Bearer t\' }" with-credentials><button type="button">Pick</button></IUpload>',
      { list },
    )
    await choose(w, file('a.txt'))
    expect(xhr().url).toBe('/api/upload')
    expect(xhr().headers).toEqual({ Authorization: 'Bearer t' })
    expect(xhr().withCredentials).toBe(true)
    expect((xhr().body!.get('doc') as File).name).toBe('a.txt')
    expect(xhr().body!.get('folder')).toBe('a.txt')
    expect(list.value).toHaveLength(1)
    expect(list.value[0]).toMatchObject({ name: 'a.txt', status: 'uploading', percent: 0 })
    expect(typeof list.value[0]!.uid).toBe('string')
    xhr().progress(40)
    await flushPromises()
    expect(list.value[0]).toMatchObject({ status: 'uploading', percent: 40 })
    xhr().finish(200, '{"status":"success","data":{"id":9}}')
    await flushPromises()
    expect(list.value[0]).toMatchObject({ status: 'done', percent: 100, response: { status: 'success', data: { id: 9 } } })
    expect(changes(w).map((c) => c.file.status)).toEqual(['uploading', 'uploading', 'done'])
    expect(changes(w).at(-1)!.fileList).toHaveLength(1)
  })

  it('a failed upload reads error, keeps the answer, shows the reason and announces it', async () => {
    stub()
    const w = mountWith('<IUpload action="/u"><button type="button">Pick</button></IUpload>')
    await choose(w, file('big.zip'))
    xhr().finish(422, '{"message":"Too big"}')
    await flushPromises()
    const last = changes(w).at(-1)!.file
    expect(last).toMatchObject({ status: 'error', response: { message: 'Too big' } })
    expect(w.get('[data-part="file"]').attributes('data-status')).toBe('error')
    expect(w.get('[data-part="file"] [data-part="status"]').text()).toContain('Too big')
    expect(w.get('[role="alert"]').text()).toBe('big.zip: upload failed, Too big')
  })

  it('announces a file when it starts, at steps of progress, and when it is done', async () => {
    stub()
    const w = mountWith('<IUpload action="/u"><button type="button">Pick</button></IUpload>')
    const live = () => w.get('[role="status"]').text()
    await choose(w, file('a.txt'))
    expect(live()).toBe('a.txt: uploading')
    xhr().progress(10)
    await flushPromises()
    expect(live()).toBe('a.txt: uploading') // below the first step
    xhr().progress(30)
    await flushPromises()
    expect(live()).toBe('a.txt: 25%')
    xhr().progress(55)
    await flushPromises()
    expect(live()).toBe('a.txt: 50%')
    xhr().finish(200, '{}')
    await flushPromises()
    expect(live()).toBe('a.txt: uploaded')
    expect(w.get('[role="status"]').attributes('aria-live')).toBe('polite')
  })

  it('each file has a progress bar with its value while it uploads', async () => {
    stub()
    const w = mountWith('<IUpload action="/u"><button type="button">Pick</button></IUpload>')
    await choose(w, file('a.txt'))
    xhr().progress(60)
    await flushPromises()
    const bar = w.get('[role="progressbar"]')
    expect(bar.attributes('aria-valuenow')).toBe('60')
    expect(bar.attributes('aria-valuemin')).toBe('0')
    expect(bar.attributes('aria-valuemax')).toBe('100')
    expect(bar.attributes('aria-label')).toBe('a.txt')
    // The fill is as wide as the bar and slides back by the part not done: translate only, as i-progress.
    const fill = bar.get<HTMLElement>('div')
    expect(fill.element.style.getPropertyValue('--upload-gap')).toBe('40%')
    expect(fill.classes()).toEqual(expect.arrayContaining(['w-full', '-translate-x-(--upload-gap)', 'rtl:translate-x-(--upload-gap)', 'transition-[translate]', 'motion-reduce:transition-none']))
    expect(w.get('[data-part="file"]').attributes('aria-busy')).toBe('true')
    xhr().finish(200, '{}')
    await flushPromises()
    expect(w.find('[role="progressbar"]').exists()).toBe(false)
  })

  it('beforeUpload false keeps the file in the list and does not send it', async () => {
    stub()
    const seen: unknown[] = []
    const list = ref<Array<Record<string, unknown>>>([])
    const before = (f: File, all: File[]) => {
      seen.push([f.name, all.length])
      return false
    }
    const w = mountWith('<IUpload v-model:file-list="list" :before-upload="before"><button type="button">Pick</button></IUpload>', { list, before })
    await choose(w, file('data.csv'))
    expect(FakeXhr.all).toHaveLength(0)
    expect(seen).toEqual([['data.csv', 1]])
    expect(list.value).toHaveLength(1)
    expect(list.value[0]!.status).toBeUndefined()
    expect((list.value[0]!.originFileObj as File).name).toBe('data.csv')
  })

  it('beforeUpload that rejects drops the file, and one that resolves true uploads it', async () => {
    stub()
    const list = ref<Array<Record<string, unknown>>>([])
    const before = (f: File) => (f.name === 'no.txt' ? Promise.reject(new Error('no')) : Promise.resolve(true))
    const w = mountWith('<IUpload v-model:file-list="list" action="/u" multiple :before-upload="before"><button type="button">Pick</button></IUpload>', { list, before })
    await choose(w, file('no.txt'), file('yes.txt'))
    expect(list.value.map((f) => f.name)).toEqual(['yes.txt'])
    expect(FakeXhr.all).toHaveLength(1)
  })

  it('maxCount 1 replaces the file, a larger count stops when full', async () => {
    const list = ref<Array<Record<string, unknown>>>([])
    const w = mountWith('<IUpload v-model:file-list="list" :max-count="1" :before-upload="() => false"><button type="button">Pick</button></IUpload>', { list })
    await choose(w, file('one.csv'))
    await choose(w, file('two.csv'))
    expect(list.value.map((f) => f.name)).toEqual(['two.csv'])
    const many = ref<Array<Record<string, unknown>>>([])
    const w2 = mountWith('<IUpload v-model:file-list="many" :max-count="2" multiple :before-upload="() => false"><button type="button">Pick</button></IUpload>', { many })
    await choose(w2, file('a.csv'), file('b.csv'), file('c.csv'))
    expect(many.value.map((f) => f.name)).toEqual(['a.csv', 'b.csv'])
  })

  it('removing a file fires remove, aborts an upload in flight and updates the list', async () => {
    stub()
    const list = ref<Array<Record<string, unknown>>>([])
    const w = mountWith('<IUpload v-model:file-list="list" action="/u"><button type="button">Pick</button></IUpload>', { list })
    await choose(w, file('a.txt'))
    const remove = w.get('[data-part="remove"]')
    expect(remove.attributes('aria-label')).toBe('Remove a.txt')
    await remove.trigger('click')
    await flushPromises()
    expect(xhr().aborted).toBe(true)
    expect(list.value).toEqual([])
    expect((component(w).emitted('remove') ?? [])[0]![0]).toMatchObject({ name: 'a.txt' })
    expect(changes(w).at(-1)!.file.status).toBe('removed')
    // An aborted upload does not turn into an error.
    expect(w.find('[role="alert"]').text()).toBe('')
  })

  it('accept filters the files from the dialog and from a drop', async () => {
    const list = ref<Array<Record<string, unknown>>>([])
    const w = mountWith('<IUpload v-model:file-list="list" accept=".csv" dragger :before-upload="() => false" multiple><p>Drop</p></IUpload>', { list })
    expect(input(w).attributes('accept')).toBe('.csv')
    await drop(w.get('[data-part="zone"]').element, [file('a.csv', 'text/csv'), file('b.png', 'image/png')])
    expect(list.value.map((f) => f.name)).toEqual(['a.csv'])
  })

  it('reject hands the page the files accept turned away, from a drop and from the dialog', async () => {
    const rejected: string[][] = []
    const onReject = (files: File[]) => rejected.push(files.map((f) => f.name))
    const w = mountWith('<IUpload accept="image/png, image/jpeg" dragger :before-upload="() => false" multiple @reject="onReject"><p>Drop</p></IUpload>', { onReject })
    await drop(w.get('[data-part="zone"]').element, [file('a.png', 'image/png'), file('b.heic', 'image/heic')])
    await choose(w, file('c.pdf', 'application/pdf'))
    await choose(w, file('d.jpg', 'image/jpeg'))
    expect(rejected).toEqual([['b.heic'], ['c.pdf']])
  })

  it('the drop zone is a button: Enter and Space open the dialog, and it marks drags', async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    const w = mountWith('<IUpload dragger action="/u" aria-label="Upload files"><p>Drop files here</p></IUpload>')
    const zone = w.get('[data-part="zone"]')
    expect(zone.attributes('role')).toBe('button')
    expect(zone.attributes('tabindex')).toBe('0')
    expect(zone.attributes('aria-label')).toBe('Upload files')
    await zone.trigger('keydown', { key: 'Enter' })
    await zone.trigger('keydown', { key: ' ' })
    await zone.trigger('click')
    expect(click).toHaveBeenCalledTimes(3)
    await zone.trigger('dragover')
    expect(zone.attributes('data-dragging')).toBe('true')
    await zone.trigger('dragleave')
    expect(zone.attributes('data-dragging')).toBeUndefined()
  })

  it('a drop on the zone adds the files and sends them', async () => {
    stub()
    const w = mountWith('<IUpload dragger action="/u" multiple><p>Drop</p></IUpload>')
    await drop(w.get('[data-part="zone"]').element, [file('a.txt'), file('b.txt')])
    expect(FakeXhr.all).toHaveLength(2)
    expect(w.findAll('[data-part="file"]')).toHaveLength(2)
  })

  it('showUploadList false hides the list but the files still go', async () => {
    stub()
    const w = mountWith('<IUpload action="/u" :show-upload-list="false"><button type="button">Pick</button></IUpload>')
    await choose(w, file('a.txt'))
    expect(w.find('[data-part="list"]').exists()).toBe(false)
    expect(FakeXhr.all).toHaveLength(1)
    // The live region still tells what happens.
    expect(w.get('[role="status"]').text()).toBe('a.txt: uploading')
  })

  it('listType picture shows a thumbnail of an image', async () => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:thumb', revokeObjectURL: () => {} }))
    const w = mountWith('<IUpload list-type="picture" :before-upload="() => false"><button type="button">Pick</button></IUpload>')
    await choose(w, file('p.png', 'image/png'))
    expect(w.get('[data-part="thumbnail"] img').attributes('src')).toBe('blob:thumb')
    await choose(w, file('d.txt'))
    expect(w.findAll('[data-part="thumbnail"] img')).toHaveLength(1)
  })

  it('a given fileList is shown, with a link for a file that has a url', () => {
    const w = mountWith('<IUpload :file-list="list"><button type="button">Pick</button></IUpload>', { list: [{ uid: '1', name: 'old.pdf', status: 'done', url: '/files/old.pdf' }] })
    expect(w.get('[data-part="file"] a').attributes('href')).toBe('/files/old.pdf')
    expect(w.get('[data-part="file"]').attributes('data-status')).toBe('done')
  })

  it('disabled takes no files', async () => {
    stub()
    const w = mountWith('<IUpload dragger disabled action="/u"><p>Drop</p></IUpload>')
    expect(input(w).attributes('disabled')).toBeDefined()
    expect(w.get('[data-part="zone"]').attributes('aria-disabled')).toBe('true')
    expect(w.get('[data-part="zone"]').attributes('tabindex')).toBeUndefined()
    await drop(w.get('[data-part="zone"]').element, [file('a.txt')])
    expect(FakeXhr.all).toHaveLength(0)
  })

  it('a drop takes one file unless several are allowed', async () => {
    const w = mountWith('<IUpload dragger>Drop</IUpload>')
    await drop(w.get('[data-part="zone"]').element, [file('a.txt'), file('b.txt')])
    expect(w.findAll('[data-part="file"]')).toHaveLength(1)
    const many = mountWith('<IUpload dragger multiple>Drop</IUpload>')
    await drop(many.get('[data-part="zone"]').element, [file('a.txt'), file('b.txt')])
    expect(many.findAll('[data-part="file"]')).toHaveLength(2)
  })

  it('a Blob from beforeUpload keeps the name of the chosen file', async () => {
    stub()
    const w = mountWith('<IUpload action="/u" :before-upload="shrink"><button>Choose</button></IUpload>', { shrink: async () => new Blob(['x']) })
    await choose(w, file('photo.png', 'image/png'))
    expect((xhr().body!.get('file') as File).name).toBe('photo.png')
  })

  it('a file whose address would run code is listed without a link', () => {
    const w = mountWith(`<IUpload :file-list="[{ uid: '1', name: 'x.pdf', url: 'javascript:alert(1)' }]" />`)
    expect(w.find('a').exists()).toBe(false)
    expect(w.get('[data-part="name"]').text()).toBe('x.pdf')
  })
})

describe('IUpload refused files', () => {
  const pick = async (w: VueWrapper, files: File[]) => {
    const input = w.get('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: files, configurable: true })
    await input.trigger('change')
    for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r))
  }
  const file = (name: string, type = 'text/plain') => new File(['x'], name, { type })

  it('keeps the current file when beforeUpload rejects its replacement', async () => {
    const w = mount(IUpload, { props: { maxCount: 1, beforeUpload: (f: File) => (f.name === 'bad.txt' ? Promise.reject(new Error('no')) : false) } })
    await pick(w, [file('good.txt')])
    await pick(w, [file('bad.txt')])
    expect(w.findAll('[data-part="name"]').map((n) => n.text())).toEqual(['good.txt'])
  })

  it('reports a wrong type and a file over the limit, each with its reason', async () => {
    const w = mount(IUpload, { props: { accept: '.txt', multiple: true, maxCount: 2, beforeUpload: () => false } })
    await pick(w, [file('a.txt'), file('b.txt'), file('c.txt'), file('d.pdf', 'application/pdf')])
    const [files, reasons] = w.emitted('reject')![0] as [File[], string[]]
    expect(files.map((f) => f.name)).toEqual(['c.txt', 'd.pdf'])
    expect(reasons).toEqual(['count', 'type'])
    expect(w.get('[data-part="rejected"]').text()).toContain('d.pdf: this file type is not accepted')
  })
})

describe('checks of beforeUpload that answer late', () => {
  const pick = (name: string) => new File(['x'], name, { type: 'text/plain' })
  const names = (w: W) => w.findAll('[data-part="name"]').map((el) => el.text())
  /** `beforeUpload` waits for the test, by the name of the file. */
  const held = () => {
    const answer: Record<string, (ok?: boolean) => void> = {}
    return { answer, before: (file: File) => new Promise<boolean>((resolve) => (answer[file.name] = (ok = true) => resolve(ok))) }
  }

  it('a file that was replaced while it was checked does not take the place of the newer one', async () => {
    stub()
    const { answer, before } = held()
    const w = mountWith('<IUpload action="/up" :max-count="1" :before-upload="before"><button>Choose</button></IUpload>', { before })
    await choose(w, pick('old.txt'))
    await choose(w, pick('new.txt'))
    answer['new.txt']!()
    await flushPromises()
    answer['old.txt']!()
    await flushPromises()
    expect(names(w)).toEqual(['new.txt'])
    expect(FakeXhr.all.map((x) => (x.body!.get('file') as File).name)).toEqual(['new.txt'])
  })

  it('two choices that are checked at once stay inside maxCount, and the page hears of the file left out', async () => {
    const { answer, before } = held()
    const reject = vi.fn()
    const w = mountWith('<IUpload multiple :max-count="2" :before-upload="before" @reject="reject"><button>Choose</button></IUpload>', { before, reject })
    await choose(w, pick('a.txt'))
    await choose(w, pick('b.txt'))
    await choose(w, pick('c.txt'))
    for (const name of ['a.txt', 'b.txt', 'c.txt']) answer[name]!()
    await flushPromises()
    expect(names(w)).toEqual(['a.txt', 'b.txt'])
    expect(reject.mock.calls.map(([files, reasons]) => [files.map((f: File) => f.name), reasons])).toEqual([[['c.txt'], ['count']]])
    expect(w.text()).toContain('c.txt: not added, the file limit is 2')
  })

  it('nothing goes up once the control has left the page', async () => {
    stub()
    const { answer, before } = held()
    const w = mountWith('<IUpload action="/up" :before-upload="before"><button>Choose</button></IUpload>', { before })
    await choose(w, pick('a.txt'))
    w.unmount()
    answer['a.txt']!()
    await flushPromises()
    expect(FakeXhr.all).toHaveLength(0)
  })

  it('a file does not come into the list of another record that the page opened meanwhile', async () => {
    stub()
    for (const record of [[{ uid: 'b', name: 'b.txt', status: 'done' }], []]) {
      const { answer, before } = held()
      const list = ref<unknown[]>([{ uid: 'a', name: 'a.txt', status: 'done' }])
      const w = mountWith('<IUpload v-model:file-list="list" action="/up" :max-count="1" :before-upload="before"><button>Choose</button></IUpload>', { before, list })
      await choose(w, pick('forA.txt'))
      list.value = record
      await flushPromises()
      answer['forA.txt']!()
      await flushPromises()
      expect(names(w)).toEqual(record.map((f) => f.name))
      expect(FakeXhr.all).toHaveLength(0)
      // The next choice is for the list that is there now.
      await choose(w, pick('next.txt'))
      answer['next.txt']!()
      await flushPromises()
      expect(names(w)).toEqual(['next.txt'])
      FakeXhr.all = []
    }
  })

  it('files that are dropped because the page put another list there are named, and the page hears of them', async () => {
    const { answer, before } = held()
    const [reject, list] = [vi.fn(), ref<unknown[]>([])]
    const w = mountWith('<IUpload v-model:file-list="list" multiple :before-upload="before" @reject="reject"><button>Choose</button></IUpload>', { before, list, reject })
    await choose(w, pick('one.txt'), pick('two.txt'))
    list.value = [{ uid: 's', name: 'saved.txt', status: 'done' }]
    await flushPromises()
    answer['one.txt']!()
    await flushPromises()
    expect(names(w)).toEqual(['saved.txt'])
    expect(reject.mock.calls.map(([files, reasons]) => [files.map((f: File) => f.name), reasons])).toEqual([[['one.txt', 'two.txt'], ['replaced', 'replaced']]])
    expect(w.text()).toContain('one.txt: not added, because the list of files changed. Choose it again')
  })

  it.each(['the form item', 'the native form'])('a reset of %s ends the check, also when the list was empty', async (kind) => {
    const { answer, before } = held()
    const form = ref<{ resetFields: () => void }>()
    const model = reactive({ files: [] as unknown[] })
    const upload = '<IUpload v-model:file-list="model.files" :before-upload="before"><button type="button">Choose</button></IUpload>'
    const w = mount({ components: { IUpload, IForm, IFormItem }, setup: () => ({ before, form, model }), template: kind === 'the form item' ? `<IForm ref="form" :model="model"><IFormItem name="files">${upload}</IFormItem></IForm>` : `<form>${upload}</form>` }, { attachTo: document.body, global: { plugins: [IspaElement] } })
    wrappers.push(w)
    await choose(w, pick('a.txt'))
    if (form.value) form.value.resetFields()
    else w.get<HTMLFormElement>('form').element.reset()
    await flushPromises()
    answer['a.txt']!()
    await flushPromises()
    expect(model.files).toEqual([])
  })

  it('a page that changes the list as the files come in, or writes the same empty list again, loses none of them', async () => {
    const { answer, before } = held()
    const list = ref<Array<{ name: string }>>()
    const w = mountWith('<IUpload multiple :file-list="list ?? []" :data-tick="tick" :before-upload="before" @update:file-list="keep"><button>Choose</button></IUpload>', { before, list, tick: ref(0), keep: (next: Array<{ name: string }>) => (list.value = next.filter((f) => f.name !== 'a.txt')) })
    await choose(w, pick('a.txt'), pick('b.txt'), pick('c.txt'))
    list.value = undefined
    await flushPromises()
    for (const name of ['a.txt', 'b.txt', 'c.txt']) {
      answer[name]!()
      await flushPromises()
    }
    expect(names(w)).toEqual(['b.txt', 'c.txt'])
  })
})

it('a file that the page adds to its list in place is shown, and stays when the person removes another', async () => {
  const list = ref([{ uid: '1', name: 'a.txt', status: 'done' }])
  const w = mountWith('<IUpload v-model:file-list="list"><button>Choose</button></IUpload>', { list })
  list.value.push({ uid: '2', name: 'b.txt', status: 'done' })
  await flushPromises()
  expect(w.findAll('[data-part="name"]').map((el) => el.text())).toEqual(['a.txt', 'b.txt'])
  await w.get('[data-part="remove"]').trigger('click')
  expect(list.value.map((f) => f.uid)).toEqual(['2'])
})

it('a list that the page empties with undefined or null, as a form reset does, is shown empty', async () => {
  for (const empty of [undefined, null]) {
    const list = ref<unknown>([{ uid: '1', name: 'a.txt', status: 'done' }])
    const w = mountWith('<IUpload v-model:file-list="list"><button>Choose</button></IUpload>', { list })
    list.value = empty
    await flushPromises()
    expect(w.findAll('[data-part="file"]')).toHaveLength(0)
  }
})
