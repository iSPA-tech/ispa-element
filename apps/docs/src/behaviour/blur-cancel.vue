<script setup lang="ts">
import { IButton, IDrawer, IForm, IFormItem, IInput, IModal } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

// A form whose buttons stand under the fields: the message of a blur moves them. `?in=modal`, `drawer` or `page`; `?check=300` lets the rule of the name answer after that time;
// `?in=...&gap=default` keeps the space of the items, where a message of one line fits; the class of the page here leaves none for it. `?summary` adds the error summary above the fields.
const query = new URLSearchParams(location.search)
const place = query.get('in') ?? 'modal'
const wait = Number(query.get('check') ?? 0)
const summary = query.has('summary')
const gap = query.get('gap') === 'default' ? '' : 'space-y-4'
const open = ref(false)
const model = reactive({ name: '', city: '', email: '' })
const form = ref<InstanceType<typeof IForm>>()
const log = ref<string[]>([])
const say = (line: string) => void log.value.push(line)
const rules = wait
  ? [{ validator: (_: unknown, value: unknown) => (say('check'), new Promise<void>((done, fail) => setTimeout(() => (value ? done() : fail(new Error('Please enter a name'))), wait))) }]
  : [{ required: true, message: 'Please enter a name' }, { min: 3, message: 'At least 3 letters' }, { pattern: /^[A-Z]*$/, message: 'Capital letters only' }]
const shell = place === 'drawer' ? IDrawer : IModal
function cancel() {
  say('cancel')
  open.value = false
  form.value?.resetFields()
}
</script>

<template>
  <IButton @click="open = true">Open</IButton>
  <component :is="place === 'page' ? 'section' : shell" v-bind="place === 'page' ? {} : { modelValue: open, title: 'New list', footer: null }" @update:model-value="open = $event">
    <IForm ref="form" :model="model" layout="vertical" :error-summary="summary" novalidate @finish="say('finish')" @finish-failed="say('failed')">
      <div :class="gap">
        <IFormItem label="Name" name="name" :rules="rules"><IInput v-model="model.name" /></IFormItem>
        <IFormItem label="City" name="city" :rules="[{ required: true, message: 'Please enter a city' }]"><IInput v-model="model.city" /></IFormItem>
        <IFormItem v-if="query.has('email')" label="Email" name="email"><IInput v-model="model.email" type="email" suggest /></IFormItem>
      </div>
      <IButton @click="cancel">Cancel</IButton>
      <IButton native-type="submit" variant="primary">Save</IButton>
      <a href="#there" @click="say('link')">Help</a>
    </IForm>
    <form @submit.prevent="say('other form')"><button type="submit">Search</button></form>
  </component>
  <output data-testid="log">{{ log.join(' ') }}</output>
</template>
