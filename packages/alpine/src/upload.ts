import { acceptsFile, requestReveal, safeHref, sendFile, type UploadFailure } from '@ispa-tech/element-core'
import { onFormReset } from './form-reset.ts'
import { uiString } from './strings.ts'
import type { Magics } from './types.ts'

type Existing = { name: string; url?: string | null; value?: string | null; status?: 'done' | 'error'; message?: string | null }

export type UploadOptions = {
  /** Where each file goes (one multipart request per file). Without it the files stay in the input and post with the form. */
  action?: string
  /** The form field of the file in the request, and the base of the posted `name[]` inputs. */
  name?: string
  data?: Record<string, unknown>
  headers?: Record<string, string>
  withCredentials?: boolean
  /** The CSRF token to send as `X-CSRF-TOKEN`. Default: the content of `<meta name="csrf-token">`. */
  csrf?: string | null
  accept?: string
  multiple?: boolean
  maxCount?: number | null
  listType?: 'text' | 'picture'
  showUploadList?: boolean
  disabled?: boolean
  dragger?: boolean
  /** Files that exist already. */
  files?: Existing[]
}

type Item = {
  uid: string
  name: string
  size?: number
  type?: string
  status?: 'uploading' | 'done' | 'error'
  percent?: number
  response?: unknown
  error?: unknown
  url?: string | null
  /** What the file posts once it is done. */
  value?: string | null
  message?: string | null
  file?: File
}

const fmt = (key: string, fallback: string, vars: Record<string, string | number>) =>
  Object.entries(vars).reduce((text, [name, value]) => text.replaceAll(`:${name}`, String(value)), uiString(key, fallback))

const tokens = (classes: string | undefined) => (classes ?? '').split(/\s+/).filter(Boolean)

/** What an answer of the server gives the form: the first of `path`, `url`, `id`, in the answer or in its `data`. */
function answerValue(response: unknown): { value: string; url?: string } | null {
  for (const level of [response, (response as { data?: unknown } | null)?.data]) {
    if (!level || typeof level !== 'object') continue
    const record = level as Record<string, unknown>
    for (const key of ['path', 'url', 'id']) {
      const found = record[key]
      if (typeof found === 'string' || typeof found === 'number') return { value: String(found), url: key === 'url' ? String(found) : undefined }
    }
  }
  return null
}

/**
 * `x-data="ispaUpload({ action, name, data, headers, withCredentials, csrf, accept, multiple, maxCount, listType, showUploadList, disabled, dragger, files })"`
 * on the root of `<x-ispa::upload>`. Mirrors `i-upload`: the native file input of the server render hides when a
 * `[data-part="trigger"]` button or a `[data-part="zone"]` drop zone takes over (found by `data-part`, with `list`,
 * `inputs`, `live`, `alert` and the `file-template`). With an `action` each chosen file goes up at once, with progress, the list
 * shows it (a `progressbar` per file), the live region announces the start, steps of 25% and the end, a failure
 * goes to the `role="alert"` region, a form that is sent while a file still goes up is refused with a line under the list (`error`; without a list the button `cancel` beside it drops those files), and the answers of the server post as hidden `name[]` inputs. Events on the root:
 * `change` (detail `{ file, fileList }`) when a file is added, changes or is removed (`status: 'removed'`), and `remove`.
 */
export function ispaUpload(options: UploadOptions = {}) {
  const action = options.action ?? ''
  const base = options.name ?? 'file'
  const disabled = options.disabled === true
  const maxCount = options.maxCount ?? null
  const items: Item[] = (options.files ?? []).map((file, i) => ({ uid: `server-${i}`, name: file.name, status: file.status ?? 'done', url: file.url ?? null, value: file.value ?? null, message: file.message ?? null }))

  const first = items.map((item) => ({ ...item }))

  // DOM nodes and requests live in plain variables: Alpine makes component state reactive, and a proxied node breaks native calls.
  let root: HTMLElement
  let input: HTMLInputElement | null = null
  let list: HTMLElement | null = null
  let stop: (() => void) | null = null
  const rows = new Map<string, HTMLElement>()
  const aborts = new Map<string, () => void>()
  const buckets = new Map<string, number>()
  const thumbs = new Map<string, string>()
  let counter = 0

  const part = <T extends HTMLElement>(name: string, within: ParentNode = root) => within.querySelector<T>(`[data-part="${name}"]`)
  const dispatch = (name: string, detail: unknown) => root.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }))
  const snapshot = (item: Item) => ({ uid: item.uid, name: item.name, size: item.size, type: item.type, status: item.status, percent: item.percent, response: item.response, error: item.error, url: item.url ?? undefined })
  const announce = (text: string) => {
    const region = part('live')
    if (region) region.textContent = text
  }
  const alertText = (text: string) => {
    const region = part('alert')
    if (region) region.textContent = text
  }
  /** The form is not sent without a file that still goes up: the input is invalid, and a submit that asked no validity is stopped. */
  const waiting = () => {
    const names = action !== '' && !disabled && input && !input.matches(':disabled') ? items.filter((item) => item.status === 'uploading').map((item) => item.name) : []
    return names.length ? fmt('upload.wait', 'Still uploading: :name. Wait until the upload is finished, or remove the file.', { name: names.join(', ') }) : ''
  }
  let told = ''
  /** Shows the reason under the list, or takes it away. A copy of the view from before this line has only the alert region, which the eye does not see. */
  function tell(text: string) {
    const own = part('error')
    const line = own ?? part('alert')
    // The region may have told of a failed upload since.
    if (line && (text || line.textContent === told)) line.textContent = text
    if (!own) line?.classList.toggle('sr-only', !text)
    const cancel = part('cancel')
    if (cancel) cancel.hidden = !text
    told = text
  }
  const takeFocus = () => (part('trigger')?.querySelector<HTMLElement>('button, a[href], [tabindex]') ?? part('zone') ?? input)?.focus()
  function refuse(focus: boolean) {
    tell(waiting())
    if (!focus) return
    // In a closed panel or a tab that is not shown nobody would read it.
    requestReveal(root)
    takeFocus()
  }
  const reason = (item: Item) => item.message ?? uiString('upload.failed', 'Upload failed')

  function csrfHeaders(): Record<string, string> {
    const headers = { ...(options.headers ?? {}) }
    if (Object.keys(headers).some((key) => key.toLowerCase() === 'x-csrf-token')) return headers
    const token = options.csrf ?? document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content
    if (token) headers['X-CSRF-TOKEN'] = token
    return headers
  }

  // ---- rendering ---------------------------------------------------------------------------------------------------

  function thumbOf(item: Item): string | undefined {
    if (item.file && item.type?.startsWith('image/') && typeof URL.createObjectURL === 'function') {
      if (!thumbs.has(item.uid)) thumbs.set(item.uid, URL.createObjectURL(item.file))
      return thumbs.get(item.uid)
    }
    return item.url && /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(item.url) ? item.url : undefined
  }

  /** Write one file's state into its row (made from the template on first use). */
  function paintRow(item: Item) {
    if (!list) return
    let row = rows.get(item.uid)
    if (!row) {
      const proto = root.querySelector<HTMLTemplateElement>('template[data-part="file-template"]')?.content.firstElementChild
      if (!proto) return
      row = proto.cloneNode(true) as HTMLElement
      rows.set(item.uid, row)
      list.append(row)
      part('remove', row)?.setAttribute('aria-label', fmt('upload.remove', 'Remove :name', { name: item.name }))
    }
    row.dataset.status = item.status ?? ''
    if (!item.status) delete row.dataset.status
    row.toggleAttribute('aria-busy', item.status === 'uploading')
    if (item.status === 'uploading') row.setAttribute('aria-busy', 'true')

    let name = part('name', row)!
    const href = safeHref(item.url)
    if (href && name.tagName !== 'A') {
      const link = document.createElement('a')
      link.className = name.className
      link.dataset.part = 'name'
      link.dataset.classLink = name.dataset.classLink ?? ''
      link.dataset.classError = name.dataset.classError ?? ''
      link.href = href
      link.target = '_blank'
      link.rel = 'noopener'
      name.replaceWith(link)
      name = link
      for (const token of tokens(link.dataset.classLink)) link.classList.add(token)
      link.classList.remove('text-ink')
    }
    name.textContent = item.name
    for (const token of tokens(name.dataset.classError)) name.classList.toggle(token, item.status === 'error')

    const bar = part('progress', row)
    if (bar) {
      bar.hidden = item.status !== 'uploading'
      bar.setAttribute('aria-label', item.name)
      bar.setAttribute('aria-valuenow', String(item.percent ?? 0))
      // The fill slides back by the part not done: translate only, as i-progress.
      bar.firstElementChild?.setAttribute('style', `--upload-gap: ${100 - Math.min(100, Math.max(0, item.percent ?? 0))}%`)
    }
    const status = part('status', row)
    if (status) {
      status.hidden = item.status !== 'error'
      status.textContent = item.status === 'error' ? reason(item) : ''
    }
    part('check', row)?.toggleAttribute('hidden', item.status !== 'done')

    const thumb = part('thumbnail', row)
    if (thumb) {
      const show = options.listType === 'picture'
      thumb.hidden = !show
      const src = show ? thumbOf(item) : undefined
      if (src && !thumb.querySelector('img')) {
        const img = document.createElement('img')
        img.className = thumb.dataset.classImage ?? ''
        img.alt = ''
        img.src = src
        thumb.replaceChildren(img)
      }
    }
    const remove = part('remove', row)
    if (remove) remove.hidden = false
  }

  /** Without an `action` the input posts the files: it holds what the list shows, whatever way a file came or left. */
  function syncInput() {
    if (action !== '' || !input || typeof DataTransfer !== 'function') return
    try {
      const keep = new DataTransfer()
      for (const item of items) if (item.file) keep.items.add(item.file)
      input.files = keep.files
    } catch {
      // The browser cannot rebuild the files: the input keeps them.
    }
  }

  /** The list, its visibility and the posted inputs follow `items`. */
  function sync() {
    if (list) list.hidden = options.showUploadList === false || items.length === 0
    if (!disabled) {
      const box = part('inputs')
      const fields = items
        .filter((item) => item.status === 'done' && item.value)
        .map((item) => {
          const hidden = document.createElement('input')
          hidden.type = 'hidden'
          hidden.name = `${base}[]`
          hidden.value = item.value!
          return hidden
        })
      box?.replaceChildren(...fields)
    }
    const why = waiting()
    input?.setCustomValidity(why)
    // The reason that is shown names the files that are left, and goes with the last one.
    if (told && told !== why) tell(why)
  }

  function patch(item: Item, changes: Partial<Item>) {
    Object.assign(item, changes)
    paintRow(item)
    sync()
    dispatch('change', { file: snapshot(item), fileList: items.map(snapshot) })
  }

  // ---- sending -----------------------------------------------------------------------------------------------------

  function start(item: Item) {
    const sent = sendFile({
      action,
      file: item.file!,
      name: base,
      data: options.data,
      headers: csrfHeaders(),
      withCredentials: options.withCredentials === true,
      onProgress: (percent) => {
        patch(item, { percent })
        // Steps of 25%, so a screen reader is not flooded.
        const bucket = Math.floor(percent / 25) * 25
        if (bucket > 0 && bucket > (buckets.get(item.uid) ?? 0)) {
          buckets.set(item.uid, bucket)
          announce(fmt('upload.progress', ':name: :percent%', { name: item.name, percent: bucket }))
        }
      },
    })
    aborts.set(item.uid, sent.abort)
    sent.promise
      .then(({ response }) => {
        const answer = answerValue(response)
        patch(item, { status: 'done', percent: 100, response, value: answer?.value ?? null, url: answer?.url ?? item.url })
        announce(fmt('upload.done', ':name: uploaded', { name: item.name }))
      })
      .catch((failure: UploadFailure) => {
        if (failure.aborted) return
        patch(item, { status: 'error', response: failure.response, error: failure, message: failure.message })
        alertText(fmt('upload.error_detail', ':name: upload failed, :message', { name: item.name, message: failure.message }))
      })
      .finally(() => {
        aborts.delete(item.uid)
        buckets.delete(item.uid)
      })
  }

  function drop(item: Item) {
    aborts.get(item.uid)?.()
    rows.get(item.uid)?.remove()
    rows.delete(item.uid)
    const url = thumbs.get(item.uid)
    if (url && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url)
    thumbs.delete(item.uid)
    items.splice(items.indexOf(item), 1)
  }

  function addFiles(picked: File[], dropped = false) {
    if (disabled) return
    // A drop follows the dialog: one file at a time unless several are allowed.
    if (dropped && !options.multiple) picked = picked.slice(0, 1)
    let incoming = picked.filter((file) => acceptsFile(file, options.accept ?? ''))
    // Files that `accept` turned away are never listed: the page hears of them to tell the person why.
    const rejected = picked.filter((file) => !incoming.includes(file))
    if (rejected.length) dispatch('reject', { files: rejected })
    if (action === '' && !(dropped && options.multiple)) {
      // The dialog replaces the files of the input, so the list starts again; a drop joins the files already there.
      for (const item of items.filter((i) => i.file)) drop(item)
    }
    if (maxCount === 1) {
      incoming = incoming.slice(0, 1)
      if (incoming.length) for (const item of [...items]) drop(item)
    } else if (maxCount) incoming = incoming.slice(0, Math.max(0, maxCount - items.length))
    for (const file of incoming) {
      const item: Item = { uid: `upload-${Date.now().toString(36)}-${++counter}`, name: file.name, size: file.size, type: file.type, file }
      if (action !== '') Object.assign(item, { status: 'uploading', percent: 0 })
      items.push(item)
      syncInput()
      paintRow(item)
      sync()
      dispatch('change', { file: snapshot(item), fileList: items.map(snapshot) })
      if (action !== '') {
        announce(fmt('upload.uploading', ':name: uploading', { name: item.name }))
        start(item)
      }
    }
    syncInput()
    sync()
  }

  function removeItem(item: Item) {
    dispatch('remove', snapshot(item))
    drop(item)
    syncInput()
    sync()
    dispatch('change', { file: { ...snapshot(item), status: 'removed' }, fileList: items.map(snapshot) })
  }

  return {
    init(this: Magics) {
      root = this.$el
      input = part<HTMLInputElement>('input')
      list = part('list')
      const trigger = part('trigger')
      const zone = part('zone')
      const takeover = trigger ?? zone

      // Alpine takes over: the button or the drop zone opens the dialog, the input hides.
      if (takeover && input) {
        takeover.hidden = false
        input.hidden = true
        input.tabIndex = -1
        input.setAttribute('aria-hidden', 'true')
      }
      // The answers of the server post instead of the emptied file input.
      if (action !== '') input?.removeAttribute('name')

      // The server drew a row for each file it knew; Alpine draws its own from the same list, so the server rows go.
      if (root.querySelector('template[data-part="file-template"]')) list?.querySelectorAll(':scope > [data-part="file"]').forEach((row) => row.remove())
      for (const item of items) paintRow(item)
      sync()

      const open = () => {
        if (!disabled) input?.click()
      }
      const onPick = (event: Event) => {
        // The native `change` of the input must not reach the page as this component's own `change` event.
        event.stopPropagation()
        if (!input) return
        const picked = [...(input.files ?? [])]
        if (action !== '') input.value = '' // the same file can be chosen again; the answers post instead
        addFiles(picked)
      }
      const onClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement
        const remove = target.closest('[data-part="remove"]')
        if (remove) {
          const entry = [...rows].find(([, row]) => row === remove.closest('[data-part="file"]'))
          const item = entry ? items.find((i) => i.uid === entry[0]) : undefined
          if (item) removeItem(item)
        } else if (target.closest('[data-part="cancel"]')) {
          for (const item of items.filter((i) => i.status === 'uploading')) removeItem(item)
          // The button is gone with the line.
          takeFocus()
        } else if (trigger?.contains(target)) open()
      }
      const onZoneClick = () => open()
      const onZoneKey = (event: KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          open()
        }
      }
      const onOver = (event: Event) => {
        event.preventDefault()
        if (!disabled && zone) zone.dataset.dragging = 'true'
      }
      const onLeave = () => {
        if (zone) delete zone.dataset.dragging
      }
      const onDrop = (event: Event) => {
        event.preventDefault()
        onLeave()
        addFiles([...((event as DragEvent).dataTransfer?.files ?? [])], true)
      }

      // `invalid` also comes when a page only asks (`checkValidity()`), so the focus moves only for a press of a button of the form.
      let pressed = false
      const onPress = (event: Event) => {
        const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button, input') : null
        if (!button || button.type !== 'submit' || button.form !== input?.form) return
        pressed = true
        setTimeout(() => (pressed = false))
      }
      const onInvalid = (event: Event) => {
        if (!waiting()) return
        // The input is hidden, so the browser cannot show its bubble there.
        event.preventDefault()
        refuse(pressed && Array.from(input!.form?.elements ?? []).find((el) => 'validity' in el && !(el as HTMLInputElement).validity.valid) === input)
      }
      // Capture on the document: before any listener of the page sends the form itself.
      const onSubmit = (event: SubmitEvent) => {
        if (event.target !== input?.form || (event.submitter as HTMLButtonElement | null)?.formNoValidate || !waiting()) return
        event.preventDefault()
        event.stopImmediatePropagation()
        refuse(true)
      }
      document.addEventListener('click', onPress, true)
      document.addEventListener('submit', onSubmit, true)
      input?.addEventListener('invalid', onInvalid)
      root.addEventListener('click', onClick)
      input?.addEventListener('change', onPick)
      zone?.addEventListener('click', onZoneClick)
      zone?.addEventListener('keydown', onZoneKey)
      zone?.addEventListener('dragover', onOver)
      zone?.addEventListener('dragleave', onLeave)
      zone?.addEventListener('drop', onDrop)
      // The browser empties the file input of a form that is reset: the list goes back to the files of the server with it.
      const stopReset = onFormReset(root, () => {
        for (const item of [...items]) drop(item)
        items.push(...first.map((item) => ({ ...item })))
        for (const item of items) paintRow(item)
        syncInput()
        sync()
      })
      stop = () => {
        stopReset()
        document.removeEventListener('click', onPress, true)
        document.removeEventListener('submit', onSubmit, true)
        input?.removeEventListener('invalid', onInvalid)
        root.removeEventListener('click', onClick)
        input?.removeEventListener('change', onPick)
        zone?.removeEventListener('click', onZoneClick)
        zone?.removeEventListener('keydown', onZoneKey)
        zone?.removeEventListener('dragover', onOver)
        zone?.removeEventListener('dragleave', onLeave)
        zone?.removeEventListener('drop', onDrop)
      }
    },

    destroy() {
      stop?.()
      for (const abort of aborts.values()) abort()
      for (const url of thumbs.values()) if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url)
    },
  }
}
