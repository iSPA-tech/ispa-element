<script setup lang="ts">
// Search and filters whose applied values live in the address: reload, share and Back give the same list.
import { IAlert, IButton, IEmpty, IInput, ISelect, ISpin } from '@ispa-tech/element-vue'
import { onBeforeUnmount, onMounted, reactive, ref, shallowRef } from 'vue'

type Person = { id: number; name: string; status: string }
type Query = { q: string; status: string }

const props = defineProps<{ search: (query: Query, signal: AbortSignal) => Promise<Person[]> }>()

const statuses = [
  { value: '', label: 'Any status' },
  { value: 'active', label: 'Active' },
  { value: 'invited', label: 'Invited' },
  { value: 'blocked', label: 'Blocked' },
]
/** What the fields show. It is applied with Enter or Search, not at each key. */
const form = reactive<Query>({ q: '', status: '' })
const rows = shallowRef<Person[]>([])
const loading = ref(true)
const failed = ref(false)
let request = 0
let controller: AbortController | undefined

/** The address is user input: an unknown status is ignored. */
function read(): Query {
  const params = new URLSearchParams(location.search)
  const status = params.get('status') ?? ''
  return { q: params.get('q') ?? '', status: statuses.some((s) => s.value === status) ? status : '' }
}

function write(query: Query) {
  // Other parameters of the page stay.
  const params = new URLSearchParams(location.search)
  for (const key of ['q', 'status'] as const) {
    if (query[key]) params.set(key, query[key])
    else params.delete(key)
  }
  const next = `${location.pathname}${params.size ? `?${params}` : ''}`
  if (next !== `${location.pathname}${location.search}`) history.pushState(null, '', next)
}

async function load() {
  const mine = ++request
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  failed.value = false
  try {
    const found = await props.search(read(), controller.signal)
    if (mine === request) rows.value = found
  } catch {
    if (mine === request) failed.value = true
  } finally {
    if (mine === request) loading.value = false
  }
}

function apply() {
  write({ q: form.q.trim(), status: form.status })
  void load()
}
function clear() {
  Object.assign(form, { q: '', status: '' })
  apply()
}
/** First load, Back and Forward: the address is the truth. */
function restore() {
  Object.assign(form, read())
  void load()
}
onMounted(() => {
  window.addEventListener('popstate', restore)
  restore()
})
onBeforeUnmount(() => {
  window.removeEventListener('popstate', restore)
  controller?.abort()
})
</script>

<template>
  <section class="flex flex-col gap-3">
    <form role="search" class="flex flex-col gap-2 sm:flex-row sm:items-end" @submit.prevent="apply">
      <label class="flex flex-1 flex-col gap-1 text-sm">Name<IInput v-model="form.q" /></label>
      <label class="flex flex-col gap-1 text-sm sm:w-44">Status<ISelect v-model="form.status" :options="statuses" /></label>
      <div class="flex gap-2">
        <IButton native-type="submit" variant="primary">Search</IButton>
        <IButton @click="clear">Clear</IButton>
      </div>
    </form>
    <p role="status" class="text-sm text-ink-muted">{{ loading ? 'Loading' : `${rows.length} found` }}</p>
    <IAlert v-if="failed" variant="danger" message="The search failed.">
      <template #action><IButton @click="load">Retry</IButton></template>
    </IAlert>
    <ISpin :spinning="loading">
      <IEmpty v-if="!rows.length && !loading && !failed" description="Nothing matches these filters." />
      <ul v-else class="divide-y divide-border">
        <li v-for="person in rows" :key="person.id" class="flex justify-between gap-2 py-2">
          <span class="min-w-0 wrap-break-word">{{ person.name }}</span><span class="text-ink-muted">{{ person.status }}</span>
        </li>
      </ul>
    </ISpin>
  </section>
</template>
