<script setup lang="ts">
import { IButton, IForm, IFormItem, IInput, IInputNumber, IRadioGroup } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { modelIs, send } from './record.ts'

// Two forms of one page with the same field names, as the rows of a table have.
const KINDS = [{ value: 'late', label: 'Late' }, { value: 'lost', label: 'Lost' }]
const models = reactive([{ reason: 'First', copies: 1, kind: 'late' }, { reason: '', copies: 2, kind: 'lost' }])
const saving = ref([false, false])
modelIs(() => models)
async function save(i: number, values: unknown) {
  saving.value[i] = true
  await send(values)
  saving.value[i] = false
}
</script>

<template>
  <IForm v-for="(model, i) in models" :key="i" :model="model" layout="vertical" :aria-label="`Form ${i + 1}`" @finish="save(i, $event)">
    <IFormItem label="Reason" name="reason" :rules="[{ required: true, message: 'Say why' }]"><IInput v-model="model.reason" /></IFormItem>
    <IFormItem label="Copies" name="copies"><IInputNumber v-model="model.copies" /></IFormItem>
    <IFormItem label="Kind" name="kind"><IRadioGroup v-model="model.kind" :options="KINDS" /></IFormItem>
    <IButton native-type="submit" :loading="saving[i]">Save</IButton>
  </IForm>
</template>
