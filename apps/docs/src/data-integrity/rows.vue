<script setup lang="ts">
import { IForm, IFormItem, IInputNumber, ISelect, ISwitch } from '@ispa-tech/element-vue'
import { reactive } from 'vue'
import { rows, SHELVES } from './books.ts'
import { modelIs, send } from './record.ts'

const model = reactive({ rows: rows() })
modelIs(() => model)
</script>

<template>
  <IForm :model="model" layout="vertical" aria-label="Rows" @finish="send(model)">
    <p><button type="submit">Save</button> <button type="button" @click="model.rows.unshift(model.rows.pop()!)">Last first</button> <button type="button" @click="model.rows.shift()">Remove first</button></p>
    <div v-for="(row, i) in model.rows" :key="row.id">
      <IFormItem :name="['rows', i, 'copies']"><IInputNumber v-model="row.copies" :aria-label="`Copies ${row.id}`" /></IFormItem>
      <IFormItem :name="['rows', i, 'shelf']"><ISelect v-model="row.shelf" :options="SHELVES" show-search option-filter-prop="label" :aria-label="`Shelf ${row.id}`" /></IFormItem>
      <IFormItem :name="['rows', i, 'lent']"><ISwitch v-model="row.lent" :aria-label="`Lent ${row.id}`" /></IFormItem>
    </div>
  </IForm>
</template>
