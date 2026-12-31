<script setup lang="ts">
import { IButton, IDatePicker, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { modelIs, SENT } from './record.ts'

// What each check of a form stops: one form for one check, and in each something that the check refuses.
const model = reactive({ title: '' })
const due = ref('2026-01-15')
const told = ref<string[]>([])
modelIs(() => told.value)
const forms = ['native', 'picker', 'busy'] as const
</script>

<template>
  <template v-for="name in forms" :key="name">
    <form :id="name" :action="SENT" method="post" target="sink" :aria-label="name">
      <p><label>Title <input name="title" :required="name === 'native'" /></label></p>
      <IDatePicker v-if="name === 'picker'" v-model="due" name="due" format="DD/MM/YYYY" aria-label="Due" />
      <p v-if="name === 'busy'"><IButton native-type="submit" loading>Saving</IButton></p>
      <p><button name="way" value="save">Save</button> <button name="way" value="draft" formnovalidate>Draft</button></p>
    </form>
    <p><button :form="name" name="way" value="outside">Outside {{ name }}</button></p>
  </template>
  <IForm id="rules" :model="model" aria-label="rules" @finish="told.push('finish')" @finish-failed="told.push('finishFailed')">
    <IFormItem label="Title" name="title" :rules="[{ required: true }]"><IInput v-model="model.title" name="title" /></IFormItem>
    <p><button name="way" value="save">Save</button> <button name="way" value="draft" formnovalidate>Draft</button></p>
  </IForm>
  <p><button form="rules" name="way" value="outside">Outside rules</button></p>
</template>
