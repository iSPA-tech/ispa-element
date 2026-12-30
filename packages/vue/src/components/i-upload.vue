<!--
  What it does: Chooses files with a button or a drop zone, sends them to a server with progress, and lists them with their state.
  How to use it: props fileList, action, name, data, headers, withCredentials, accept, multiple, maxCount, listType, showUploadList, beforeUpload, disabled, dragger; slots default; events update:fileList, change, remove, reject.
  Footprint: fluid, min-width the zone is 100% wide with 24px of padding.
  Needs: none.
  Docs: https://element.ispa.tech/components/upload
-->
<script setup lang="ts">
import { acceptsFile, safeHref, sendFile, type UploadFailure } from '@ispa-tech/element-core'
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { FORM_ITEM, heldTexts } from '../form-context'
import { useFormField } from '../form-field'
import { CLOSE_ICON } from '../icons'

// class, style and ordinary attributes go to the root; the aria attributes that name the control go to the drop zone.
defineOptions({ name: 'IUpload', inheritAttrs: false })

/** A file of the list: what `fileList` takes and what the events give. */
export type UploadFile = {
  uid: string
  name: string
  size?: number
  type?: string
  status?: 'uploading' | 'done' | 'error' | 'removed'
  percent?: number
  response?: unknown
  error?: unknown
  originFileObj?: File
  url?: string
  thumbUrl?: string
}

const props = defineProps({
  fileList: { type: Array as PropType<UploadFile[] | null>, default: null },
  action: { type: String, default: '' },
  name: { type: String, default: 'file' },
  data: { type: [Object, Function] as PropType<Record<string, unknown> | ((file: File) => Record<string, unknown>) | null>, default: null },
  headers: { type: Object as PropType<Record<string, string> | null>, default: null },
  withCredentials: { type: Boolean, default: false },
  accept: { type: String, default: '' },
  multiple: { type: Boolean, default: false },
  maxCount: { type: Number as PropType<number | null>, default: null },
  listType: { type: String, default: 'text' },
  showUploadList: { type: Boolean, default: true },
  beforeUpload: { type: Function as PropType<((file: File, fileList: File[]) => boolean | Blob | Promise<boolean | Blob | void> | void) | null>, default: null },
  disabled: { type: Boolean, default: false },
  dragger: { type: Boolean, default: false },
})
const emit = defineEmits(['update:fileList', 'change', 'remove', 'reject'])

const attrs = useAttrs()
const field = useFormField()
const isDisabled = computed(() => props.disabled || field.disabled())
const config = useIspaConfig()
const input = ref<HTMLInputElement | null>(null)
const dragging = ref(false)
const several = computed(() => props.multiple || (props.maxCount !== null && props.maxCount > 1))

// The files are the page's (`v-model:fileList`), or kept here when it does not bind them.
const files = ref<UploadFile[]>([...(props.fileList ?? [])])
// A page that empties its list with `null` or `undefined`, as a form reset does, has no files either.
// The copy also tells of a file that the page adds or takes away in place.
let givenOut = false
// A check of `beforeUpload` that began before the page put other files here, or before a reset of the form, is over.
let replaced = 0
let resets = 0
watch(
  () => [...(props.fileList ?? [])],
  (next) => {
    // No file is left of those before: the page shows another record. What it does to a list that this control has just given out is no such change.
    if (!givenOut && next.length + files.value.length && !next.some((file) => files.value.some((old) => old.uid === file.uid))) replaced++
    files.value = next
  },
)
const context = inject(FORM_ITEM, null)
const held = context ? heldTexts.get(context) : undefined
const key = Symbol()
const onReset = () => void resets++
held?.add(key, { message: () => '', settle: () => {}, cancel: onReset, hush: () => {}, focus: () => false, typing: () => false })
let form: HTMLFormElement | null | undefined
onMounted(() => (form = input.value?.form)?.addEventListener('reset', onReset))
const aborts = new Map<string, () => void>()
const buckets = new Map<string, number>()

const fmt = (key: string, fallback: string, vars: Record<string, string | number>) =>
  Object.entries(vars).reduce((text, [name, value]) => text.replace(`{${name}}`, String(value)), config.t(key, fallback))
const liveText = ref('')
const alertText = ref('')
const rejectText = ref('')
const announce = (kind: 'uploading' | 'done', file: UploadFile) => {
  liveText.value = kind === 'done' ? fmt('ispa.upload.done', '{name}: uploaded', { name: file.name }) : fmt('ispa.upload.uploading', '{name}: uploading', { name: file.name })
}

function setFiles(next: UploadFile[]) {
  files.value = next
  givenOut = true
  void nextTick(() => (givenOut = false))
  emit('update:fileList', next)
}
/** Change one file, tell the page, and return the changed file. */
function patch(uid: string, changes: Partial<UploadFile>): UploadFile | undefined {
  const at = files.value.findIndex((f) => f.uid === uid)
  if (at < 0) return undefined
  const file = { ...files.value[at]!, ...changes }
  const next = [...files.value]
  next[at] = file
  setFiles(next)
  emit('change', { file, fileList: next })
  return file
}

/** Says which files were left out and why, or takes the line away when there are none. */
function refuse(rejected: File[], reasons: string[]) {
  rejectText.value = rejected
    .map((f, i) => (reasons[i] === 'type'
      ? fmt('ispa.upload.rejected_type', '{name}: this file type is not accepted', { name: f.name })
      : reasons[i] === 'replaced' ? fmt('ispa.upload.rejected_replaced', '{name}: not added, because the list of files changed. Choose it again', { name: f.name })
      : fmt('ispa.upload.rejected_count', '{name}: not added, the file limit is {max}', { name: f.name, max: props.maxCount! })))
    .join('. ')
  if (rejected.length) emit('reject', rejected, reasons)
}

let counter = 0
const newUid = () => `upload-${Date.now().toString(36)}-${++counter}`

function start(uid: string, name: string, blob: File) {
  const data = typeof props.data === 'function' ? props.data(blob) : (props.data ?? undefined)
  const sent = sendFile({
    action: props.action,
    file: blob,
    fileName: name,
    name: props.name,
    data,
    headers: props.headers ?? undefined,
    withCredentials: props.withCredentials,
    onProgress: (percent) => {
      patch(uid, { percent })
      // Progress is announced in steps of 25%, so a screen reader is not flooded.
      const bucket = Math.floor(percent / 25) * 25
      if (bucket > 0 && bucket > (buckets.get(uid) ?? 0)) {
        buckets.set(uid, bucket)
        liveText.value = fmt('ispa.upload.progress', '{name}: {percent}%', { name, percent: bucket })
      }
    },
  })
  aborts.set(uid, sent.abort)
  sent.promise
    .then(({ response }) => {
      const file = patch(uid, { status: 'done', percent: 100, response })
      if (file) announce('done', file)
      field.onFieldChange()
    })
    .catch((failure: UploadFailure) => {
      if (failure.aborted) return
      const file = patch(uid, { status: 'error', response: failure.response, error: failure })
      if (file) alertText.value = fmt('ispa.upload.error_detail', '{name}: upload failed, {message}', { name, message: failure.message })
      field.onFieldChange()
    })
    .finally(() => {
      aborts.delete(uid)
      buckets.delete(uid)
    })
}

// A check of `beforeUpload` can answer after a newer choice took the place, or after the control left the page.
let choices = 0
let placed = 0
let gone = false
async function addFiles(picked: File[]) {
  if (isDisabled.value) return
  const choice = ++choices
  const [began, form] = [replaced, resets]
  const accepted = picked.filter((f) => acceptsFile(f, props.accept))
  const room = props.maxCount === 1 ? 1 : props.maxCount ? Math.max(0, props.maxCount - files.value.length) : accepted.length
  const incoming = accepted.slice(0, room)
  // Refused files are never listed: the person reads why here, and the page hears of them with a reason for each.
  const rejected = picked.filter((f) => !incoming.includes(f))
  refuse(rejected, rejected.map((f) => (accepted.includes(f) ? 'count' : 'type')))
  for (const [i, file] of incoming.entries()) {
    let blob = file
    let send = props.action !== ''
    if (props.beforeUpload) {
      try {
        const result = await props.beforeUpload(file, incoming)
        if (result === false) send = false
        else if (result instanceof Blob) blob = result as File
      } catch {
        continue // a rejected promise drops the file
      }
      if (gone || form !== resets || (props.maxCount === 1 && choice < placed)) return
      if (began !== replaced) {
        // The list may be the late answer of a server for the same record, so the person is told.
        const left = incoming.slice(i)
        return refuse(left, left.map(() => 'replaced'))
      }
      if (props.maxCount && props.maxCount > 1 && files.value.length >= props.maxCount) {
        refuse([file], ['count'])
        continue
      }
    }
    placed = choice
    // The current file of a one-file upload goes only now, when the new one has passed its check.
    if (props.maxCount === 1) {
      for (const f of files.value) aborts.get(f.uid)?.()
      setFiles([])
    }
    const item: UploadFile = { uid: newUid(), name: file.name, size: file.size, type: file.type, originFileObj: file, ...(send ? { status: 'uploading', percent: 0 } : {}) }
    const next = [...files.value, item]
    setFiles(next)
    emit('change', { file: item, fileList: next })
    field.onFieldChange()
    if (send) {
      announce('uploading', item)
      start(item.uid, item.name, blob)
    }
  }
}

function onPick(event: Event) {
  const el = event.target as HTMLInputElement
  const picked = [...(el.files ?? [])]
  el.value = '' // the same file can be chosen again
  void addFiles(picked)
}
const open = () => {
  if (!isDisabled.value) input.value?.click()
}
function onZoneKey(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    open()
  }
}
function onDrop(event: DragEvent) {
  dragging.value = false
  const dropped = [...(event.dataTransfer?.files ?? [])]
  // A drop follows the dialog: one file at a time unless several are allowed.
  void addFiles(several.value ? dropped : dropped.slice(0, 1))
}
function remove(file: UploadFile) {
  emit('remove', file)
  aborts.get(file.uid)?.()
  const next = files.value.filter((f) => f.uid !== file.uid)
  setFiles(next)
  emit('change', { file: { ...file, status: 'removed' }, fileList: next })
  field.onFieldChange()
}

// --- how the list looks
const thumbs = new Map<string, string>()
function thumbOf(file: UploadFile): string | undefined {
  if (file.thumbUrl) return file.thumbUrl
  if (file.originFileObj && file.type?.startsWith('image/')) {
    if (!thumbs.has(file.uid)) thumbs.set(file.uid, URL.createObjectURL(file.originFileObj))
    return thumbs.get(file.uid)
  }
  return file.url && /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(file.url) ? file.url : undefined
}
onBeforeUnmount(() => {
  gone = true
  held?.remove(key)
  form?.removeEventListener('reset', onReset)
  for (const url of thumbs.values()) URL.revokeObjectURL(url)
  for (const abort of aborts.values()) abort()
})
const reason = (file: UploadFile) => {
  const message = (file.error as { message?: string } | undefined)?.message ?? (file.response as { message?: string } | undefined)?.message
  return message ?? config.t('ispa.upload.failed', 'Upload failed')
}
const ARIA = ['aria-label', 'aria-labelledby', 'aria-describedby']
const zoneAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([k]) => ARIA.includes(k))))
// Without a zone the button names itself: the root is the group that carries the label and the message of the form item.
const groupAttrs = computed(() => {
  const label = field.labelledBy(attrs)
  const message = field.describedBy(attrs['aria-describedby'])
  return props.dragger || (!label && !message) ? {} : { role: 'group', 'aria-labelledby': label, 'aria-describedby': message }
})
// The words in the zone say what to do, so the label of the form item is read before them.
const zoneId = useId()
const zoneLabel = computed(() => {
  const own = field.labelledBy(attrs)
  return own && own !== attrs['aria-labelledby'] ? `${own} ${zoneId}` : own
})
const rootAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([k]) => !ARIA.includes(k) || !props.dragger)))
defineExpose({ open })
</script>

<template>
  <div class="i-upload" v-bind="{ ...rootAttrs, ...groupAttrs }" :data-list-type="listType" @focusout="field.onFocusout">
    <input ref="input" hidden type="file" tabindex="-1" aria-hidden="true" :accept="accept || undefined" :multiple="several" :disabled="isDisabled" @change="onPick" />
    <div
      v-if="dragger"
      role="button"
      class="flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border-strong bg-surface-sunken px-6 py-8 text-center text-sm text-ink outline-0 transition-colors duration-fast hover:border-ink-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none data-[dragging=true]:border-primary data-[dragging=true]:bg-primary-soft"
      :class="[isDisabled ? 'cursor-not-allowed opacity-50 hover:border-border-strong' : null, field.invalid() ? 'border-danger hover:border-danger' : null]"
      :tabindex="isDisabled ? undefined : 0"
      :aria-disabled="isDisabled ? 'true' : undefined"
      :data-dragging="dragging ? 'true' : undefined"
      v-bind="zoneAttrs"
      :id="zoneId"
      :aria-labelledby="zoneLabel"
      :aria-describedby="field.describedBy(attrs['aria-describedby'])"
      data-part="zone"
      @click="open"
      @keydown="onZoneKey"
      @dragover.prevent="dragging = !isDisabled"
      @dragleave="dragging = false"
      @drop.prevent="onDrop"
    ><slot /></div>
    <span v-else class="inline-block rounded-md" :class="field.invalid() ? 'ring-1 ring-danger' : null" data-part="trigger" @click="open"><slot /></span>

    <ul v-if="showUploadList && files.length" class="m-0 mt-2 list-none space-y-1 p-0" :aria-label="config.t('ispa.upload.files', 'Files')" data-part="list">
      <li
        v-for="file in files"
        :key="file.uid"
        class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-hover"
        :data-status="file.status"
        :aria-busy="file.status === 'uploading' ? 'true' : undefined"
        data-part="file"
      >
        <span v-if="listType === 'picture'" class="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface-sunken text-ink-faint inset-ring inset-ring-border" data-part="thumbnail">
          <img v-if="thumbOf(file)" class="size-full object-cover" :src="thumbOf(file)" alt="" />
          <svg v-else class="size-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M5 2.5h6.5L15 6v11.5H5z M11.5 2.5V6H15" /></svg>
        </span>
        <div class="min-w-0 flex-1">
          <a v-if="safeHref(file.url)" class="block truncate text-primary-ink hover:underline" :href="safeHref(file.url)" target="_blank" rel="noopener" data-part="name">{{ file.name }}</a>
          <span v-else class="block truncate" :class="file.status === 'error' ? 'text-danger-ink' : 'text-ink'" data-part="name">{{ file.name }}</span>
          <div
            v-if="file.status === 'uploading'"
            class="mt-1 h-1 overflow-hidden rounded-full bg-track"
            role="progressbar"
            :aria-label="file.name"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="file.percent ?? 0"
            data-part="progress"
          >
            <div class="h-full w-full -translate-x-(--upload-gap) rtl:translate-x-(--upload-gap) rounded-full bg-primary-mark transition-[translate] duration-base motion-reduce:transition-none" :style="{ '--upload-gap': `${100 - Math.min(100, Math.max(0, file.percent ?? 0))}%` }" />
          </div>
          <div v-else-if="file.status === 'error'" class="text-xs text-danger-ink" data-part="status">{{ reason(file) }}</div>
        </div>
        <svg v-if="file.status === 'done'" class="size-4 shrink-0 text-success-mark" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
        <button
          type="button"
          class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-faint outline-0 hover:text-ink-muted focus-visible:outline-2 focus-visible:outline-focus"
          :aria-label="fmt('ispa.upload.remove', 'Remove {name}', { name: file.name })"
          data-part="remove"
          @click="remove(file)"
        >
          <svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path :d="CLOSE_ICON" /></svg>
        </button>
      </li>
    </ul>

    <p v-if="rejectText" class="mt-1 text-xs text-danger-ink" role="alert" data-part="rejected">{{ rejectText }}</p>

    <!-- What happens to the files is told here, whether the list is shown or not. -->
    <div class="sr-only" role="status" aria-live="polite" data-part="live">{{ liveText }}</div>
    <div class="sr-only" role="alert" data-part="alert">{{ alertText }}</div>
  </div>
</template>
