<script setup lang="ts">
import { computed, ref } from 'vue'

type Parish = { uuid: string; name: string; deanery: string; members: number; status: string }
const deaneries = ['Northgate', 'Riverside', 'Eastside', 'Westfield']
const all: Parish[] = Array.from({ length: 23 }, (_, i) => ({
  uuid: `p${i + 1}`,
  name: `Parish ${i + 1}`,
  deanery: deaneries[i % 4]!,
  members: 120 + ((i * 37) % 400),
  status: i % 5 === 0 ? 'draft' : 'active',
}))
const columns = [
  { title: 'Parish', dataIndex: 'name', key: 'name', width: 180, fixed: 'left' },
  { title: 'Deanery', dataIndex: 'deanery', key: 'deanery', width: 160 },
  { title: 'Members', dataIndex: 'members', key: 'members', width: 120, align: 'right', sorter: true },
  { title: 'Status', dataIndex: 'status', key: 'status', width: 120 },
]
// A server page: the example cuts it, as an API would.
const page = ref(1)
const order = ref<string | undefined>()
const rows = computed(() => {
  const sorted = order.value ? [...all].sort((a, b) => (order.value === 'ascend' ? a.members - b.members : b.members - a.members)) : all
  return sorted.slice((page.value - 1) * 10, page.value * 10)
})
const chosen = ref<Array<string | number>>([])
const log = ref('Nothing yet')
function onChange(pagination: { current: number }, _filters: unknown, sorter: { order?: string }) {
  page.value = pagination.current
  order.value = sorter.order
  log.value = `change page ${pagination.current} order ${sorter.order ?? 'none'}`
}
</script>

<template>
  <div class="space-y-8 p-6">
    <section aria-labelledby="table-server">
      <h2 id="table-server" class="mb-3 text-sm font-semibold">Server pages, sort and selection</h2>
      <i-table
        :columns="columns"
        :data-source="rows"
        row-key="uuid"
        size="small"
        :scroll="{ x: 720 }"
        :pagination="{ current: page, pageSize: 10, total: all.length }"
        :row-selection="{ selectedRowKeys: chosen, onChange: (keys: Array<string | number>) => (chosen = keys) }"
        @change="onChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <i-tag :color="record.status === 'active' ? 'success' : 'default'">{{ record.status }}</i-tag>
          </template>
        </template>
      </i-table>
      <p class="mt-2 text-sm text-ink-muted" data-testid="log">{{ log }}</p>
      <p class="text-sm text-ink-muted" data-testid="chosen">{{ chosen.length }} selected</p>
    </section>

    <section aria-labelledby="table-empty">
      <h2 id="table-empty" class="mb-3 text-sm font-semibold">Empty, middle size</h2>
      <i-table :columns="columns.slice(1)" :data-source="[]" row-key="uuid" size="middle" />
    </section>
  </div>
</template>
