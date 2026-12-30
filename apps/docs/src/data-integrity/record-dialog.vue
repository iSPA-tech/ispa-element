<script setup lang="ts">
import { IForm, IFormItem, IInput, IInputNumber, IModal } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { modelIs, send } from './record.ts'

const model = reactive({ id: 0, title: '', copies: 0 })
modelIs(() => model)
const open = ref(false)
const form = ref<InstanceType<typeof IForm>>()
function edit(id: number) {
  form.value?.resetFields()
  Object.assign(model, { id, title: `Book ${id}`, copies: id })
  open.value = true
}
async function save(values: Record<string, unknown>) {
  const answer = await send({ ...values, id: model.id })
  if (answer.status === 422) form.value?.setFieldErrors((await answer.json()).errors, values)
}
Object.assign(window, { edit, shut: () => (open.value = false) })
</script>

<template>
  <IModal v-model="open" title="Book" :footer="null">
    <IForm ref="form" :model="model" layout="vertical" aria-label="Book" @finish="save">
      <IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem>
      <IFormItem label="Copies" name="copies"><IInputNumber v-model="model.copies" /></IFormItem>
      <button type="submit">Save</button>
    </IForm>
  </IModal>
</template>
