<script setup lang="ts">
import { IButton, IDatePicker, IForm, IFormItem, IInput, IInputNumber, ISelect, ISlider, ISwitch } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { FIRST, SHELVES } from './books.ts'
import { modelIs, send } from './record.ts'

const model = reactive({ ...FIRST })
modelIs(() => model)
const form = ref<InstanceType<typeof IForm>>()
const saving = ref(false)
async function save(values: unknown) {
  saving.value = true
  await send(values)
  saving.value = false
}
</script>

<template>
  <IForm ref="form" :model="model" layout="vertical" aria-label="Book" @finish="save">
    <p><IButton native-type="submit" :loading="saving">Save</IButton> <IButton @click="form!.resetFields()">Reset</IButton></p>
    <IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem>
    <IFormItem label="Copies" name="copies"><IInputNumber v-model="model.copies" /></IFormItem>
    <IFormItem label="Lent" name="lent"><ISwitch v-model="model.lent" aria-label="Lent" /></IFormItem>
    <IFormItem label="Score" name="score"><ISlider v-model="model.score" aria-label="Score" /></IFormItem>
    <IFormItem label="Shelf" name="shelf"><ISelect v-model="model.shelf" :options="SHELVES" show-search option-filter-prop="label" aria-label="Shelf" /></IFormItem>
    <IFormItem label="Due" name="due"><IDatePicker v-model="model.due" format="DD/MM/YYYY" value-format="YYYY-MM-DD" aria-label="Due" /></IFormItem>
  </IForm>
</template>
