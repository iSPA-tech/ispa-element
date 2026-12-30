<script setup lang="ts">
// A table that keeps its columns on a phone: it scrolls sideways and the action stays in view.
import { IButton, ITable, type TableColumn } from '@ispa-tech/element-vue'

type Person = { id: number; name: string; email: string; status: string; joined: string }

defineProps<{ rows: Person[]; edit: (person: Person) => void }>()

// Every column has a width: a fixed column sets the table layout to fixed. `scroll.x` is their sum.
const columns: TableColumn[] = [
  { title: 'Name', dataIndex: 'name', width: 180 },
  { title: 'Email', dataIndex: 'email', width: 230 },
  { title: 'Status', dataIndex: 'status', width: 110 },
  { title: 'Joined', dataIndex: 'joined', width: 130, sorter: (a, b) => String(a.joined).localeCompare(String(b.joined)) },
  { title: 'Edit', key: 'edit', width: 84, fixed: 'right' },
]
</script>

<template>
  <section aria-label="People, all columns">
    <!-- The scroll padding is the width of the fixed column: without it a header that takes the focus can stop behind that column. -->
    <ITable class="**:data-[part=scroll]:scroll-pe-21" :columns="columns" :data-source="rows" row-key="id" size="middle" :pagination="false" :scroll="{ x: 734 }">
      <template #bodyCell="{ column, record }">
        <IButton v-if="column.key === 'edit'" :aria-label="`Edit ${record.name}`" @click="edit(record as Person)">Edit</IButton>
      </template>
    </ITable>
  </section>
</template>
