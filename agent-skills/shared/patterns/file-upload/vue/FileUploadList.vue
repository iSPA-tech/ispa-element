<script setup lang="ts">
// Choose files, send them with progress, and refuse what the server would refuse before sending it.
import { IAlert, IButton, IUpload } from '@ispa-tech/element-vue'
import { computed, onBeforeUnmount, ref } from 'vue'

type Files = NonNullable<InstanceType<typeof IUpload>['$props']['fileList']>

type Send = (file: File, progress: (percent: number) => void, signal: AbortSignal) => Promise<unknown>

const props = withDefaults(
  defineProps<{
    /** The upload address. The component sends to it by itself. */
    action?: string
    /** Instead of `action`: your own client sends each file, with your headers. */
    send?: Send
    maxMegabytes?: number
    maxFiles?: number
  }>(),
  { action: '', send: undefined, maxMegabytes: 2, maxFiles: 3 },
)

const files = ref<Files>([])
const tooLarge = ref('')
const uploading = computed(() => files.value.some((file) => file.status === 'uploading'))
const uploaded = computed(() => files.value.filter((file) => file.status === 'done').length)

/** A convenience for the person, not a protection: the server checks the size and the type again. */
function beforeUpload(file: File) {
  tooLarge.value = ''
  if (file.size <= props.maxMegabytes * 1024 * 1024) return true
  tooLarge.value = `${file.name} is larger than ${props.maxMegabytes} MB and was not added.`
  // A rejected promise keeps the file out of the list.
  return Promise.reject(new Error('too large'))
}

const running = new Map<string, AbortController>()
const patch = (uid: string, changes: Partial<Files[number]>) => (files.value = files.value.map((file) => (file.uid === uid ? { ...file, ...changes } : file)))
/** With `send` the component only lists the file: the upload and its states are done here. */
function changed({ file }: { file: Files[number] }) {
  if (!props.send || file.status || !file.originFileObj || running.has(file.uid)) return
  const controller = new AbortController()
  running.set(file.uid, controller)
  patch(file.uid, { status: 'uploading', percent: 0 })
  props
    .send(file.originFileObj, (percent) => patch(file.uid, { percent }), controller.signal)
    .then(
      () => patch(file.uid, { status: 'done', percent: 100 }),
      (error) => !controller.signal.aborted && patch(file.uid, { status: 'error', error }),
    )
    .finally(() => running.delete(file.uid))
}
const removed = (file: Files[number]) => running.get(file.uid)?.abort()
onBeforeUnmount(() => running.forEach((controller) => controller.abort()))
</script>

<template>
  <section class="flex flex-col gap-3">
    <p id="upload-help" class="text-sm text-ink-muted">PNG, JPEG or PDF, up to {{ maxMegabytes }} MB each, {{ maxFiles }} files.</p>
    <IUpload
      v-model:file-list="files"
      :action="action"
      accept=".png,.jpg,.jpeg,.pdf"
      :max-count="maxFiles"
      multiple
      :before-upload="beforeUpload"
      @change="changed"
      @remove="removed"
    >
      <IButton aria-describedby="upload-help">Choose files</IButton>
    </IUpload>
    <IAlert v-if="tooLarge" variant="danger" :message="tooLarge" />
    <p role="status" class="text-sm text-ink-muted">{{ uploading ? 'Uploading. Keep this page open.' : `${uploaded} uploaded` }}</p>
  </section>
</template>
