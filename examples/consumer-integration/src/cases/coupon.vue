<!-- A discount: a number, a choice whose value is a number, and a range of days, each with a rule that only says required. -->
<script setup lang="ts">
import { IFormItem, IInput, IInputNumber, IRangePicker, ISelect } from '@ispa-tech/element-vue'
import EditScreen from '../EditScreen.vue'
import { createStore } from '../fake-api'

type Coupon = { id: number; code: string; amount: number | null; categoryId: number | null; days: string[] | null }
const store = createStore<Coupon>([
  { id: 1, code: 'SPRING', amount: 10, categoryId: 2, days: ['2030-03-01', '2030-03-31'] },
  { id: 2, code: 'BLANK', amount: null, categoryId: null, days: null },
])
const categories = [
  { label: 'Everything', value: 0 },
  { label: 'Books', value: 1 },
  { label: 'Games', value: 2 },
]
const needed = (message: string) => [{ required: true, message }]
const rules = { code: needed('Enter a code'), amount: needed('Enter an amount'), categoryId: needed('Choose a category'), days: needed('Choose the days') }
</script>

<template>
  <edit-screen title="coupon" :columns="[{ title: 'Code', dataIndex: 'code' }, { title: 'Amount', dataIndex: 'amount' }]" :store="store" :rules="rules">
    <template #default="{ draft }">
      <i-form-item label="Code" name="code"><i-input v-model="draft.code" /></i-form-item>
      <i-form-item label="Amount" name="amount"><i-input-number v-model="draft.amount" :min="0" :max="100" class="w-full" /></i-form-item>
      <i-form-item label="Category" name="categoryId"><i-select v-model="draft.categoryId as number" :options="categories" /></i-form-item>
      <i-form-item label="Days" name="days"><i-range-picker v-model="draft.days" value-format="YYYY-MM-DD" class="w-full" /></i-form-item>
    </template>
  </edit-screen>
</template>
