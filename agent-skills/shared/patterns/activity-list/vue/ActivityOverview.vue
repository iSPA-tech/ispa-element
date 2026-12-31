<script setup lang="ts">
// Recent activity with a date filter, and how much happened on each day, as bars or as a table of the same numbers.
import { IAlert, IButton, IEmpty, IRangePicker, ISpin } from '@ispa-tech/element-vue'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

type Entry = { id: number; at: string; who: string; action: string }
type Range = { from: string | null; to: string | null }

const props = defineProps<{ load: (range: Range, signal: AbortSignal) => Promise<Entry[]> }>()

/** The newest days the overview draws. */
const DAYS = 14
const value = ref<string[] | null>(null)
const entries = shallowRef<Entry[]>([])
const loading = ref(true)
const failed = ref(false)
const table = ref(false)
let request = 0
let controller: AbortController | undefined

/** The local calendar day. `toISOString()` would give the day in UTC, which is another day near midnight. */
const day = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const time = (date: Date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

const newest = computed(() => entries.value.map((entry) => ({ ...entry, when: new Date(entry.at) })).sort((a, b) => +b.when - +a.when))
/** Every day from the first to the last entry, the quiet ones too: a gap left out would look like none. */
const perDay = computed(() => {
  if (!newest.value.length) return []
  const counts = new Map<string, number>()
  for (const entry of newest.value) counts.set(day(entry.when), (counts.get(day(entry.when)) ?? 0) + 1)
  const first = day(newest.value.at(-1)!.when)
  const days: { day: string; count: number }[] = []
  for (const date = new Date(newest.value[0]!.when); days.length < DAYS && day(date) >= first; date.setDate(date.getDate() - 1))
    days.push({ day: day(date), count: counts.get(day(date)) ?? 0 })
  return days.reverse()
})
const most = computed(() => Math.max(1, ...perDay.value.map((d) => d.count)))

async function fetchEntries() {
  const mine = ++request
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  failed.value = false
  try {
    const answer = await props.load({ from: value.value?.[0] ?? null, to: value.value?.[1] ?? null }, controller.signal)
    if (mine === request) entries.value = answer
  } catch {
    if (mine === request) failed.value = true
  } finally {
    if (mine === request) loading.value = false
  }
}
function change(next: unknown) {
  value.value = next as string[] | null
  void fetchEntries()
}
onMounted(fetchEntries)
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <section class="flex flex-col gap-3">
    <div role="group" aria-label="Days" class="flex flex-col gap-1 text-sm">
      <span aria-hidden="true">Days</span>
      <IRangePicker :model-value="value" value-format="YYYY-MM-DD" format="YYYY-MM-DD" :placeholder="['First day', 'Last day']" class="w-full max-w-sm" @update:model-value="change" />
    </div>
    <p role="status" class="text-sm text-ink-muted">{{ loading ? 'Loading' : `${entries.length} entries` }}</p>
    <IAlert v-if="failed" variant="danger" message="The activity did not load.">
      <template #action><IButton @click="fetchEntries">Retry</IButton></template>
    </IAlert>
    <ISpin :spinning="loading">
      <IEmpty v-if="!entries.length && !loading && !failed" description="Nothing happened in these days." />
      <div v-else-if="entries.length" class="flex flex-col gap-4">
        <figure class="flex flex-col gap-2">
          <figcaption class="flex items-center justify-between gap-2">
            <span class="text-sm font-semibold">Entries per day</span>
            <IButton variant="link" class="dark:hover:text-primary-ink" :aria-pressed="table" @click="table = !table">Show as table</IButton>
          </figcaption>
          <table v-if="table" class="w-full max-w-xs text-sm">
            <thead>
              <tr class="border-b border-border text-start">
                <th scope="col" class="py-1 text-start font-semibold">Day</th>
                <th scope="col" class="py-1 text-end font-semibold">Entries</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in perDay" :key="d.day" class="border-b border-border">
                <th scope="row" class="py-1 text-start font-normal">{{ d.day }}</th>
                <td class="py-1 text-end tabular-nums">{{ d.count }}</td>
              </tr>
            </tbody>
          </table>
          <ul v-else class="flex flex-col gap-1">
            <li v-for="d in perDay" :key="d.day" class="flex items-center gap-2 text-sm">
              <time :datetime="d.day" class="w-24 shrink-0 tabular-nums text-ink-muted">{{ d.day }}</time>
              <svg aria-hidden="true" class="h-2 min-w-0 flex-1 fill-primary forced-colors:fill-[CanvasText]">
                <rect :width="`${(d.count / most) * 100}%`" height="100%" rx="2" />
              </svg>
              <span class="w-6 shrink-0 text-end tabular-nums">{{ d.count }}</span>
            </li>
          </ul>
        </figure>
        <ol aria-label="Recent activity" class="divide-y divide-border border-t border-border">
          <li v-for="entry in newest" :key="entry.id" class="flex flex-col gap-x-3 py-2 text-sm sm:flex-row sm:justify-between">
            <span class="min-w-0 wrap-break-word"><span class="font-semibold">{{ entry.who }}</span> {{ entry.action }}</span>
            <time :datetime="entry.at" class="shrink-0 tabular-nums text-ink-muted">{{ day(entry.when) }} {{ time(entry.when) }}</time>
          </li>
        </ol>
      </div>
    </ISpin>
  </section>
</template>
