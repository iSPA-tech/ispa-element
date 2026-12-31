<script setup lang="ts">
// A long operation that runs on the server: progress, leaving and coming back, cancel and the result.
import { IAlert, IButton, IProgress } from '@ispa-tech/element-vue'
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

type Job = { state: 'running' | 'done' | 'failed' | 'cancelled'; percent: number; message?: string; url?: string }

const props = withDefaults(
  defineProps<{
    start: () => Promise<{ id: string }>
    /** `null` when the server no longer knows the job. */
    status: (id: string, signal: AbortSignal) => Promise<Job | null>
    /** The server may have finished first: the next `status` says what happened. */
    cancel: (id: string) => Promise<unknown>
    /** Where the id of the running job is kept, one per kind of job and user. */
    storageKey?: string
    interval?: number
  }>(),
  { storageKey: 'export-job', interval: 2000 },
)

const id = ref<string | null>(null)
const job = shallowRef<Job | null>(null)
const starting = ref(false)
const cancelling = ref(false)
const lost = ref(false)
const problem = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
let controller: AbortController | undefined
/** An answer is used only if nothing newer was asked for since. */
let asked = 0
let gone = false

const remember = (value: string | null) => {
  id.value = value
  try {
    if (value) localStorage.setItem(props.storageKey, value)
    else localStorage.removeItem(props.storageKey)
  } catch {}
}

/** One request at a time: the next one is planned when this one has answered. */
async function poll() {
  clearTimeout(timer)
  controller?.abort()
  controller = new AbortController()
  const mine = ++asked
  const current = id.value
  if (!current) return
  try {
    const answer = await props.status(current, controller.signal)
    if (mine !== asked || gone) return
    lost.value = false
    job.value = answer
    if (!answer) {
      remember(null)
      problem.value = 'The server no longer has this export.'
      return
    }
    if (answer.state === 'running') return void (timer = setTimeout(poll, props.interval))
    cancelling.value = false
    remember(null)
  } catch {
    if (mine !== asked || gone) return
    // The job goes on without this page: keep what was last known and ask again.
    lost.value = true
    timer = setTimeout(poll, props.interval * 2)
  }
}

async function begin() {
  if (starting.value || id.value) return
  starting.value = true
  problem.value = ''
  job.value = null
  try {
    const started = await props.start()
    remember(started.id)
    if (gone) return
    job.value = { state: 'running', percent: 0 }
    void poll()
  } catch {
    problem.value = 'The export did not start.'
  } finally {
    starting.value = false
  }
}

async function stop() {
  if (cancelling.value || !id.value) return
  cancelling.value = true
  problem.value = ''
  try {
    await props.cancel(id.value)
    if (!gone) void poll()
  } catch {
    cancelling.value = false
    problem.value = 'Cancelling failed. The export is still running.'
  }
}

onMounted(() => {
  try {
    id.value = localStorage.getItem(props.storageKey)
  } catch {}
  if (id.value) void poll()
})
onBeforeUnmount(() => {
  gone = true
  clearTimeout(timer)
  controller?.abort()
})
</script>

<template>
  <section class="flex flex-col items-start gap-3">
    <IButton variant="primary" :loading="starting || !!id" @click="begin">Export people</IButton>
    <IAlert v-if="problem" variant="danger" :message="problem" class="w-full" />
    <div v-if="id" class="flex w-full max-w-md flex-col gap-2">
      <IProgress :percent="job?.percent ?? 0" :show-info="false" aria-label="Export progress" />
      <div class="flex items-center justify-between gap-3 text-sm">
        <span>{{ lost ? 'Cannot reach the server. Trying again.' : cancelling ? 'Cancelling' : `${job?.percent ?? 0}% done. You can leave this page.` }}</span>
        <IButton variant="link" class="dark:hover:text-primary-ink" :loading="cancelling" @click="stop">Cancel export</IButton>
      </div>
    </div>
    <div role="status" class="text-sm">
      <p v-if="job?.state === 'done'">
        Export ready. <a v-if="job.url" :href="job.url" class="text-primary-ink underline">Download</a>
      </p>
      <p v-else-if="job?.state === 'cancelled'">Export cancelled. Nothing was written.</p>
      <p v-else-if="job?.state === 'failed'">Export failed. {{ job.message }}</p>
    </div>
  </section>
</template>
