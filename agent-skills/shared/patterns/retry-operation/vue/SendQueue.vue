<script setup lang="ts">
// A failed load or send that can be repeated. One send per row at a time, and a repeat carries the same key, so that the server
// can tell a second attempt from a second order.
import { IAlert, IButton, IEmpty, ISkeleton, ITag } from '@ispa-tech/element-vue'
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef } from 'vue'

type Row = { id: string; label: string; detail?: string }
type State = { status: 'sending' | 'failed' | 'sent'; reason?: string }

const props = defineProps<{
  load: (signal: AbortSignal) => Promise<Row[]>
  /** Rejects with `{ message }` to say why. `key` stays the same for every attempt on this row. */
  send: (id: string, key: string) => Promise<unknown>
}>()

const rows = shallowRef<Row[] | null>(null)
const loading = ref(false)
const failed = ref(false)
const states = reactive<Record<string, State>>({})
/** Kept until the row is sent. */
const keys = new Map<string, string>()
const said = ref<Record<string, HTMLElement | undefined>>({})
const controller = new AbortController()

async function reload() {
  if (loading.value) return
  loading.value = true
  try {
    rows.value = await props.load(controller.signal)
    failed.value = false
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
onMounted(reload)
onBeforeUnmount(() => controller.abort())

async function deliver(row: Row) {
  const state = states[row.id]?.status
  if (state === 'sending' || state === 'sent') return
  const key = keys.get(row.id) ?? crypto.randomUUID()
  keys.set(row.id, key)
  states[row.id] = { status: 'sending' }
  try {
    await props.send(row.id, key)
    keys.delete(row.id)
    states[row.id] = { status: 'sent' }
    // The button goes: keep the focus in the row if it was there.
    const held = document.activeElement?.closest('[data-row]')?.getAttribute('data-row') === row.id
    await nextTick()
    if (held) said.value[row.id]?.focus()
  } catch (failure) {
    states[row.id] = { status: 'failed', reason: (failure as { message?: string })?.message || 'No answer from the server.' }
  }
}
</script>

<template>
  <section class="flex flex-col gap-3" :aria-busy="loading">
    <IAlert v-if="failed" variant="danger" message="The list did not load.">
      <template #action><IButton :loading="loading" @click="reload">Retry</IButton></template>
    </IAlert>
    <div v-if="rows === null && loading" role="status" aria-label="Loading"><ISkeleton :lines="4" /></div>
    <IEmpty v-else-if="rows && !rows.length" description="Nothing to send." />
    <ul v-else-if="rows" class="divide-y divide-border">
      <li v-for="row in rows" :key="row.id" :data-row="row.id" class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
        <span class="min-w-0 flex-1 wrap-break-word">
          {{ row.label }} <span v-if="row.detail" class="text-ink-muted">{{ row.detail }}</span>
        </span>
        <ITag v-if="states[row.id]?.status === 'failed'" color="error">Not sent</ITag>
        <span
          v-if="states[row.id]?.status === 'sent'"
          :ref="(element: unknown) => (said[row.id] = element as HTMLElement)"
          tabindex="-1"
          class="rounded-sm px-2 py-1"
        >
          Sent
        </span>
        <IButton v-else variant="link" class="dark:hover:text-primary-ink" :loading="states[row.id]?.status === 'sending'" :aria-label="`${states[row.id]?.status === 'failed' ? 'Retry' : 'Send'} ${row.label}`" @click="deliver(row)">
          {{ states[row.id]?.status === 'failed' ? 'Retry' : 'Send' }}
        </IButton>
        <p v-if="states[row.id]?.status === 'failed'" class="w-full text-ink-muted">{{ states[row.id]!.reason }}</p>
      </li>
    </ul>
    <p role="status" class="sr-only">
      {{ Object.values(states).filter((s) => s.status === 'sent').length }} sent, {{ Object.values(states).filter((s) => s.status === 'failed').length }} not sent
    </p>
  </section>
</template>
