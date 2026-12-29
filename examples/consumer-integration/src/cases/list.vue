<!-- A server-side list: filters, pages, rows chosen over several pages, and deleting after a question. -->
<script setup lang="ts">
import { IButton, IFormItem, IInput, IPopconfirm, ISelect, ITable, IForm } from '@ispa-tech/element-vue'
import { reactive, ref, shallowRef, watch } from 'vue'
import { request } from '../fake-api'

type Item = { id: number; name: string; stateId: number }
const PAGE = 5
let items: Item[] = Array.from({ length: 23 }, (_, i) => ({ id: i + 1, name: `${i % 2 ? 'Plum' : 'Pear'} ${i + 1}`, stateId: i % 3 }))
const states = ['Draft', 'Live', 'Closed'].map((label, value) => ({ label, value }))

const filters = reactive<{ q: string; stateId?: number }>({ q: '' })
const query = ref<{ q: string; stateId?: number; page: number }>({ q: '', page: 1 })
const rows = shallowRef<Item[]>([])
const total = ref(0)
const loading = ref(false)
const chosen = ref<number[]>([])

let latest = 0
async function load() {
  const mine = ++latest
  loading.value = true
  const { q, stateId, page } = query.value
  const answer = await request('list', query.value, () => {
    const found = items.filter((item) => item.name.toLowerCase().includes(q.toLowerCase()) && (stateId === undefined || item.stateId === stateId))
    return { rows: found.slice((page - 1) * PAGE, page * PAGE), total: found.length }
  })
  // The answer of an older query is dropped.
  if (mine !== latest) return
  rows.value = answer.rows
  total.value = answer.total
  loading.value = false
}
watch(query, load, { immediate: true })

const apply = () => (query.value = { ...filters, page: 1 })
/** The listener returns its promise, so the question stays busy meanwhile, and open when the server refuses. */
async function remove(ids: number[]) {
  await request('delete', { ids }, () => (items = items.filter((item) => !ids.includes(item.id))))
  chosen.value = chosen.value.filter((id) => !ids.includes(id))
  await load()
}
</script>

<template>
  <main class="mx-auto max-w-3xl p-6">
    <i-form :model="filters" layout="vertical" class="grid grid-cols-3 items-end gap-4" @finish="apply">
      <i-form-item label="Name" name="q"><i-input v-model="filters.q" /></i-form-item>
      <i-form-item label="State" name="stateId"><i-select v-model="filters.stateId" :options="states" allow-clear /></i-form-item>
      <div class="mb-6"><i-button native-type="submit">Filter</i-button></div>
    </i-form>
    <div class="mb-3 flex items-center gap-3">
      <span data-testid="chosen">{{ chosen.length }} chosen</span>
      <i-popconfirm :title="`Delete ${chosen.length} rows?`" ok-type="danger" ok-text="Delete" @confirm="() => remove(chosen)">
        <i-button danger :disabled="!chosen.length">Delete chosen</i-button>
      </i-popconfirm>
    </div>
    <i-table
      :columns="[{ title: 'Name', dataIndex: 'name' }, { title: 'Actions', key: 'actions' }]"
      :data-source="rows"
      row-key="id"
      size="small"
      :loading="loading"
      :row-label="(row: any) => row.name"
      :row-selection="{ selectedRowKeys: chosen, onChange: (keys) => (chosen = keys as number[]) }"
      :pagination="{ current: query.page, pageSize: PAGE, total, onChange: (page) => (query = { ...query, page }) }"
    >
      <template #bodyCell="{ column, record }">
        <i-popconfirm v-if="column.key === 'actions'" :title="`Delete ${record.name}?`" ok-type="danger" ok-text="Delete" @confirm="() => remove([record.id as number])">
          <i-button size="sm" danger>Remove {{ record.name }}</i-button>
        </i-popconfirm>
      </template>
    </i-table>
  </main>
</template>
