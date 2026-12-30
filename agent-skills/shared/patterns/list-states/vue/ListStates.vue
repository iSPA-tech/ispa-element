<script setup lang="ts">
// The four states of a list: first load, empty, error and ready. A failed reload keeps the rows that were there.
import { IAlert, IButton, IEmpty, ISkeleton } from '@ispa-tech/element-vue'
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

type Person = { id: number; name: string }

const props = defineProps<{ load: (signal: AbortSignal) => Promise<Person[]> }>()

/** `null` until the first answer: "not loaded" and "empty" are different. */
const rows = shallowRef<Person[] | null>(null)
const loading = ref(false)
const failed = ref(false)
let request = 0
let controller: AbortController | undefined

async function reload() {
  const mine = ++request
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  try {
    const answer = await props.load(controller.signal)
    if (mine !== request) return
    rows.value = answer
    failed.value = false
  } catch {
    if (mine === request) failed.value = true
  } finally {
    if (mine === request) loading.value = false
  }
}
onMounted(reload)
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <section class="flex flex-col gap-3" :aria-busy="loading">
    <div class="flex justify-end"><IButton :loading="loading" @click="reload">Reload</IButton></div>
    <IAlert v-if="failed" variant="danger" :message="rows ? 'Reloading failed. These rows may be old.' : 'The list did not load.'">
      <template #action><IButton @click="reload">Retry</IButton></template>
    </IAlert>
    <div v-if="rows === null && loading" role="status" aria-label="Loading"><ISkeleton :lines="4" /></div>
    <IEmpty v-else-if="rows && !rows.length" description="No people yet." />
    <ul v-else-if="rows" class="divide-y divide-border">
      <li v-for="person in rows" :key="person.id" class="py-2 wrap-break-word">{{ person.name }}</li>
    </ul>
  </section>
</template>
