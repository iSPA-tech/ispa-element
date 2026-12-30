<script setup lang="ts">
// The history of a record: who changed what, from what, to what, grouped by day.
import { IAlert, IButton, IEmpty, ISkeleton, ITimeline, ITimelineItem } from '@ispa-tech/element-vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

type Change = { field: string; before: string; after: string }
type Entry = { id: number; at: string; who: string; action: string; changes: Change[] }

const props = defineProps<{
  load: (cursor: string | null, signal: AbortSignal) => Promise<{ entries: Entry[]; next: string | null }>
}>()

const entries = shallowRef<Entry[]>([])
const next = ref<string | null>(null)
const loading = ref(true)
const failed = ref(false)
const root = ref<HTMLElement>()
const controller = new AbortController()

const day = (at: string) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const time = (at: string) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const days = computed(() => {
  const groups = new Map<string, Entry[]>()
  for (const entry of entries.value) {
    const key = day(entry.at)
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }
  return [...groups]
})

async function more() {
  if (loading.value && entries.value.length) return
  loading.value = true
  failed.value = false
  const first = entries.value.length === 0
  try {
    const answer = await props.load(next.value, controller.signal)
    entries.value = [...entries.value, ...answer.entries]
    next.value = answer.next
    loading.value = false
    if (first || !answer.entries[0]) return
    await nextTick()
    root.value?.querySelector<HTMLElement>(`[data-entry="${answer.entries[0].id}"]`)?.focus()
  } catch {
    failed.value = true
    loading.value = false
  }
}

onMounted(() => {
  loading.value = false
  void more()
})
onBeforeUnmount(() => controller.abort())
</script>

<template>
  <section ref="root" class="flex flex-col gap-3">
    <h1 class="text-lg font-semibold">History</h1>
    <div v-if="!entries.length && loading" role="status" aria-label="Loading history"><ISkeleton :lines="4" /></div>
    <IEmpty v-else-if="!entries.length && !failed" description="Nothing has changed yet." />
    <div v-for="[title, list] in days" :key="title" class="flex flex-col gap-2">
      <h2 class="text-sm font-semibold text-ink-muted">{{ title }}</h2>
      <ITimeline>
        <ITimelineItem v-for="entry in list" :key="entry.id">
          <div :data-entry="entry.id" tabindex="-1" class="rounded-md text-sm">
            <p class="wrap-break-word">
              <span class="font-medium">{{ entry.who }}</span> {{ entry.action }}
              <time :datetime="entry.at" class="text-ink-muted">at {{ time(entry.at) }}</time>
            </p>
            <ul v-if="entry.changes.length" class="mt-1 text-ink-muted">
              <li v-for="change in entry.changes" :key="change.field" class="wrap-break-word">
                {{ change.field }}: from <span class="text-ink">{{ change.before || 'empty' }}</span> to
                <span class="text-ink">{{ change.after || 'empty' }}</span>
              </li>
            </ul>
          </div>
        </ITimelineItem>
      </ITimeline>
    </div>
    <IAlert v-if="failed" variant="danger" :message="entries.length ? 'Older entries did not load.' : 'The history did not load.'">
      <template #action><IButton @click="more">Retry</IButton></template>
    </IAlert>
    <IButton v-else-if="next !== null" class="self-start" :loading="loading" @click="more">Load more</IButton>
    <p v-if="entries.length" role="status" class="text-sm text-ink-muted">{{ entries.length }} entries shown</p>
  </section>
</template>
