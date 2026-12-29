<!-- A price tier: a price that may be 0, a limit, a switch that may be off, and a first day kept as a dayjs object. -->
<script setup lang="ts">
import { IDatePicker, IFormItem, IInput, IInputNumber, ISwitch } from '@ispa-tech/element-vue'
import dayjs, { type Dayjs } from 'dayjs'
import EditScreen from '../EditScreen.vue'
import { createStore } from '../fake-api'

type Plan = { id: number; name: string; price: number | null; seats: number | null; active: boolean; from: string | null }
type Draft = Omit<Plan, 'from'> & { from: Dayjs | null }
const store = createStore<Plan>([
  { id: 1, name: 'Starter', price: 0, seats: 3, active: false, from: '2030-01-15' },
  { id: 2, name: 'Unset', price: null, seats: null, active: true, from: null },
])
const toDraft = (plan: Plan): Draft => ({ ...plan, from: plan.from ? dayjs(plan.from) : null })
const toRecord = (draft: Draft): Plan => ({ ...draft, from: draft.from?.format('YYYY-MM-DD') ?? null })
const needed = [{ required: true }]
</script>

<template>
  <edit-screen title="plan" :columns="[{ title: 'Name', dataIndex: 'name' }, { title: 'Price', dataIndex: 'price' }]" :store="store" :to-draft="toDraft" :to-record="toRecord">
    <template #default="{ draft }">
      <i-form-item label="Name" name="name" :rules="needed"><i-input v-model="draft.name" /></i-form-item>
      <i-form-item label="Price" name="price" :rules="needed"><i-input-number v-model="draft.price" :min="0" :precision="0" addon-after="USD" class="w-full" /></i-form-item>
      <i-form-item label="Seats" name="seats" :rules="needed"><i-input-number v-model="draft.seats" :min="1" class="w-full" /></i-form-item>
      <i-form-item label="Active" name="active" :rules="needed"><i-switch v-model="draft.active" /></i-form-item>
      <i-form-item label="First day" name="from" :rules="needed"><i-date-picker v-model="draft.from" class="w-full" /></i-form-item>
    </template>
  </edit-screen>
</template>
