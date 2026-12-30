<script setup lang="ts">
import { ISortableList } from '@ispa-tech/element-vue'
import { reactive } from 'vue'
import { modelIs, send } from './record.ts'

// The page adds rows to its list in place. A new row has no id until it is saved.
type Row = { id: number | null; label: string }
const model = reactive<{ rows: Row[] | null }>({ rows: null })
modelIs(() => model)
const load = () => (model.rows = [{ id: 1, label: 'One' }, { id: 2, label: 'Two' }])
const add = (label: string) => model.rows!.push({ id: null, label })
</script>

<template>
  <form aria-label="Order" @submit.prevent="send({ rows: model.rows?.map((row) => row.label) ?? null })">
    <p>
      <button type="submit">Save</button> <button type="button" @click="load">Load</button>
      <button v-for="label in ['New A', 'New B', 'New C']" :key="label" type="button" @click="add(label)">Add {{ label }}</button>
    </p>
    <ISortableList v-model="model.rows" />
  </form>
</template>
