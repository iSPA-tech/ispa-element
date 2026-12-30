<script setup lang="ts">
import { IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive } from 'vue'
import { modelIs, send } from './record.ts'

// The rule asks the server whether the title is free.
const model = reactive({ title: 'Dune' })
modelIs(() => model)
const free = async (_rule: unknown, value: unknown) => {
  const { taken } = await (await fetch(`/data-integrity-search?q=${encodeURIComponent(String(value))}`)).json()
  if (taken) throw new Error('Taken')
}
</script>

<template>
  <IForm :model="model" layout="vertical" aria-label="Book" @finish="send">
    <p><button type="submit">Save</button></p>
    <IFormItem label="Title" name="title" :rules="[{ validator: free, trigger: 'blur' }]"><IInput v-model="model.title" /></IFormItem>
  </IForm>
</template>
