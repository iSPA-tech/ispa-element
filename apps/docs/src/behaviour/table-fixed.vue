<script setup lang="ts">
import { ITable } from '@ispa-tech/element-vue'

const middle = ['Email', 'Phone', 'City', 'Team', 'Joined'].map((title) => ({ title, dataIndex: title.toLowerCase(), key: title, width: 90, sorter: true }))
const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name', width: 110, fixed: 'left' as const, sorter: true },
  ...middle,
  { title: 'Action', key: 'action', width: 90, fixed: 'right' as const },
]
const rows = [1, 2].map((id) => ({ id, name: `Person ${id}`, email: 'a', phone: 'b', city: 'c', team: 'd', joined: 'e' }))
</script>

<template>
  <button type="button">Before</button>
  <ITable :columns="columns" :data-source="rows" row-key="id" :row-selection="{}" :pagination="false" :scroll="{ x: 700 }">
    <template #bodyCell="{ column, record }"><button v-if="column.key === 'action'" type="button">Edit {{ record.id }}</button></template>
  </ITable>
  <button type="button">After</button>
</template>
