<script setup lang="ts">
// Filter by a range of days. The request gets calendar days as `YYYY-MM-DD` text, never a moment in time.
import { IAlert, IButton, IEmpty, IRangePicker, ISpin } from '@ispa-tech/element-vue'
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

type Person = { id: number; name: string; joined: string }
type Range = { from: string | null; to: string | null }

const props = defineProps<{ load: (range: Range, signal: AbortSignal) => Promise<Person[]> }>()

const value = ref<string[] | null>(null)
const rows = shallowRef<Person[]>([])
const loading = ref(true)
const failed = ref(false)
let request = 0
let controller: AbortController | undefined

async function fetchRows() {
  const mine = ++request
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  failed.value = false
  try {
    const answer = await props.load({ from: value.value?.[0] ?? null, to: value.value?.[1] ?? null }, controller.signal)
    if (mine === request) rows.value = answer
  } catch {
    if (mine === request) failed.value = true
  } finally {
    if (mine === request) loading.value = false
  }
}
function change(next: unknown) {
  value.value = next as string[] | null
  void fetchRows()
}
onMounted(fetchRows)
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <section class="flex flex-col gap-3">
    <div role="group" aria-label="Joined between" class="flex flex-col gap-1 text-sm">
      <span aria-hidden="true">Joined between</span>
      <IRangePicker
        :model-value="value"
        value-format="YYYY-MM-DD"
        format="YYYY-MM-DD"
        :placeholder="['First day', 'Last day']"
        class="w-full max-w-sm"
        @update:model-value="change"
      />
    </div>
    <p role="status" class="text-sm text-ink-muted">{{ loading ? 'Loading' : `${rows.length} found` }}</p>
    <IAlert v-if="failed" variant="danger" message="The list did not load.">
      <template #action><IButton @click="fetchRows">Retry</IButton></template>
    </IAlert>
    <ISpin :spinning="loading">
      <IEmpty v-if="!rows.length && !loading && !failed" description="Nobody joined in these days." />
      <ul v-else class="divide-y divide-border">
        <li v-for="person in rows" :key="person.id" class="flex justify-between gap-2 py-2">
          <span class="min-w-0 wrap-break-word">{{ person.name }}</span><time :datetime="person.joined" class="shrink-0 text-ink-muted">{{ person.joined }}</time>
        </li>
      </ul>
    </ISpin>
  </section>
</template>
