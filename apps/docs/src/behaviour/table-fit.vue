<script setup lang="ts">
import { IButton, ITable, type TableColumn } from '@ispa-tech/element-vue'
import { computed, ref } from 'vue'
import { loans, type Loan } from './table-fit'

const q = new URLSearchParams(location.search)
const plain = q.has('plain')
const data = ref<Loan[]>(q.has('empty') ? [] : q.has('many') ? Array.from({ length: 500 }, (_, i) => ({ ...loans[i % 3]!, id: i + 1 })) : loans)
const columns = computed<TableColumn[]>(() => [
  { title: 'Book', dataIndex: 'book', key: 'book', sorter: (a, b) => String(a.book).localeCompare(String(b.book)) },
  { title: 'Reader', dataIndex: 'reader', key: 'reader' },
  { title: 'Category', dataIndex: 'category', key: 'category', fold: plain ? undefined : 'lg' },
  { title: 'Fecha de devolución prevista', dataIndex: 'due', key: 'due', width: 130, sorter: (a, b) => String(a.due).localeCompare(String(b.due)) },
  { title: 'Copies', dataIndex: 'copies', key: 'copies', numeric: true, width: 90 },
  { title: 'Note', dataIndex: 'note', key: 'note', fold: plain ? undefined : 'md' },
  { title: 'Actions', key: 'actions', align: 'right', label: false },
])
const chosen = ref<Array<string | number>>([])
const width = ref(Number(q.get('width')) || undefined)
Object.assign(window, { setWidth: (value: number) => (width.value = value) })
const clicked = ref('')
</script>

<template>
  <button type="button">Before</button>
  <form id="form" @submit.prevent>
    <div id="box" :style="{ width: width ? `${width}px` : undefined }">
      <ITable
        :columns="columns" :data-source="data" row-key="id" caption="Loans" size="small" :stack="plain ? undefined : 'sm'" :loading="q.has('loading')"
        :row-selection="q.has('bare') ? undefined : { selectedRowKeys: chosen, onChange: (keys) => (chosen = keys) }" :pagination="q.has('many') ? { pageSize: 100 } : { pageSize: 2 }"
      >
        <template #bodyCell="{ column, record }">
          <a v-if="column.key === 'book'" href="#book">{{ record.book }}</a>
          <input v-else-if="column.key === 'copies'" :name="`copies-${record.id}`" :value="record.copies" :aria-label="`Copies ${record.id}`" size="3" class="rounded border border-border-strong px-1" />
          <span v-else-if="column.key === 'actions'" class="inline-flex gap-1">
            <IButton size="sm" @click="clicked = `renew ${record.id}`">Renew {{ record.id }}</IButton>
            <IButton size="sm" variant="text">Return {{ record.id }}</IButton>
          </span>
        </template>
        <template v-if="q.has('expand')" #expandedRowRender="{ record }">More about {{ record.reader }}</template>
      </ITable>
    </div>
  </form>
  <button type="button">After</button>
  <output id="clicked">{{ clicked }}</output>
</template>
