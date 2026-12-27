<script setup lang="ts">
import { ITable } from '@ispa-tech/element-vue'
const columns = [{ key: 'name', title: 'Name', dataIndex: 'name' }]
const rows = [{ id: 1, name: 'Ada' }, { id: 2, name: 'Grace' }]
</script>

<template>
  <ITable :columns="columns" :data-source="rows" row-key="id" :pagination="false" />
</template>
