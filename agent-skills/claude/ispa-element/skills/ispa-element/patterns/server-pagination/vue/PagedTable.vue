<script setup lang="ts">
// A table whose pages come from the server. Only the answer to the newest request is shown.
import { IAlert, IButton, IPagination, ITable } from '@ispa-tech/element-vue'
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

type Person = { id: number; name: string; email: string }

const props = defineProps<{
  load: (query: { page: number; pageSize: number }, signal: AbortSignal) => Promise<{ rows: Person[]; total: number }>
}>()

const columns = [
  { title: 'Name', dataIndex: 'name' },
  { title: 'Email', dataIndex: 'email', ellipsis: true },
]
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const rows = shallowRef<Person[]>([])
const loading = ref(true)
const failed = ref(false)
let request = 0
let controller: AbortController | undefined

async function fetchPage() {
  const mine = ++request
  controller?.abort()
  controller = new AbortController()
  loading.value = true
  failed.value = false
  try {
    const answer = await props.load({ page: page.value, pageSize: pageSize.value }, controller.signal)
    // The number is checked as well as aborted: a backend that ignores the signal still answers.
    if (mine !== request) return
    const last = Math.max(1, Math.ceil(answer.total / pageSize.value))
    total.value = answer.total
    // Rows were removed and this page is gone.
    if (page.value > last) {
      page.value = last
      return fetchPage()
    }
    rows.value = answer.rows
  } catch {
    if (mine === request) failed.value = true
  } finally {
    if (mine === request) loading.value = false
  }
}

/** One handler for both changes. A new size starts at page 1 here, so every adapter behaves the same. */
function change(next: number, size: number) {
  page.value = size === pageSize.value ? next : 1
  pageSize.value = size
  void fetchPage()
}
onMounted(fetchPage)
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <section class="flex flex-col gap-3">
    <IAlert v-if="failed" variant="danger" message="This page did not load.">
      <template #action><IButton @click="fetchPage">Retry</IButton></template>
    </IAlert>
    <ITable :columns="columns" :data-source="rows" row-key="id" :loading="loading" :pagination="false" />
    <IPagination
      :model-value="page"
      :page-size="pageSize"
      :total="total"
      :show-size-changer="true"
      :page-size-options="[10, 20]"
      @change="change"
    />
    <p role="status" class="text-sm text-ink-muted">{{ total }} people, page {{ page }}</p>
  </section>
</template>
