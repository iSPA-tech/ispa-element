<script setup lang="ts">
import { IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { defineComponent, h, reactive, ref } from 'vue'

// Two panels of one form. KeepAlive holds the one that is not shown: its field is still checked, but it is not on the page.
const model = reactive<Record<string, string>>({ First: '', Second: '' })
const panel = (name: string) =>
  defineComponent({ render: () => h(IFormItem, { label: name, name, required: true }, () => h(IInput, { modelValue: model[name], 'onUpdate:modelValue': (text: unknown) => (model[name] = String(text)) })) })
const panels: Record<string, ReturnType<typeof panel>> = { First: panel('First'), Second: panel('Second') }
const shown = ref('First')
</script>

<template>
  <button v-for="(_, name) in panels" :key="name" type="button" @click="shown = String(name)">Show {{ name }}</button>
  <IForm :model="model" name="kept" layout="vertical">
    <KeepAlive><component :is="panels[shown]" /></KeepAlive>
    <button type="submit">Save</button>
  </IForm>
</template>
