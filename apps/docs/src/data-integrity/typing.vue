<script setup lang="ts">
import { IColorInput, IForm, IFormItem, IInput, IInputNumber } from '@ispa-tech/element-vue'
import { reactive, ref, watch } from 'vue'
import { modelIs, send } from './record.ts'

// Fields whose text is a value only once it is read, in a page that checks the form at every change, as for a Save button that waits for it.
const model = reactive({ title: 'Shelf', color: '#112233', copies: 5 as number | null })
modelIs(() => model)
const form = ref<InstanceType<typeof IForm>>()
const ready = ref(true)
watch(model, () => form.value!.validate().then(() => (ready.value = true), () => (ready.value = false)))
</script>

<template>
  <IForm ref="form" :model="model" layout="vertical" aria-label="Shelf" @finish="send">
    <p><button type="submit">Save</button> <output>{{ ready ? 'Ready' : 'Not ready' }}</output></p>
    <IFormItem label="Title" name="title" :rules="[{ required: true }]"><IInput v-model="model.title" /></IFormItem>
    <IFormItem label="Colour" name="color"><IColorInput v-model="model.color" /></IFormItem>
    <IFormItem label="Copies" name="copies"><IInputNumber v-model="model.copies" :min="5" :precision="2" /></IFormItem>
  </IForm>
</template>
