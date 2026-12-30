<script setup lang="ts">
import { IDatePicker, IForm, IFormItem, IInput, IRangePicker, ITimePicker, ITimeRangePicker } from '@ispa-tech/element-vue'
import { computed, reactive, ref, type Component } from 'vue'

// One picker with an old value, in an IForm that sends what `finish` gives, or (`&form=native`) in a form that the browser sends, with the value in
// a hidden field as a page without IForm does it, or (`&form=none`) in no form, where a button sends the model. `&name=off` takes the name of the item away. The test reads the requests.
const query = new URLSearchParams(location.search)
const native = query.get('form') === 'native'
const PICKERS: Record<string, { is: Component; value: string | string[]; valueFormat: string; format: string }> = {
  date: { is: IDatePicker, value: '2026-01-15', valueFormat: 'YYYY-MM-DD', format: 'DD/MM/YYYY' },
  'date-time': { is: IDatePicker, value: '2026-01-15 08:00', valueFormat: 'YYYY-MM-DD HH:mm', format: 'DD/MM/YYYY HH:mm' },
  'range-time': { is: IRangePicker, value: ['2026-01-10 08:00', '2026-01-20 17:00'], valueFormat: 'YYYY-MM-DD HH:mm', format: 'DD/MM/YYYY HH:mm' },
  range: { is: IRangePicker, value: ['2026-01-10', '2026-01-20'], valueFormat: 'YYYY-MM-DD', format: 'DD/MM/YYYY' },
  time: { is: ITimePicker, value: '08:00', valueFormat: 'HH:mm', format: 'HH:mm' },
  'time-range': { is: ITimeRangePicker, value: ['08:00', '17:30'], valueFormat: 'HH:mm', format: 'HH:mm' },
}
const { is, value, valueFormat, format } = PICKERS[query.get('kind') ?? 'date']!
const attrs = {
  valueFormat,
  format: query.get('format') ?? format,
  ...(query.has('min') && { disabledDate: (day: { valueOf(): number }) => day.valueOf() < new Date(`${query.get('min')}T00:00:00`).getTime() }),
  ...(query.get('kind')?.endsWith('-time') && { showTime: { format: 'HH:mm' } }),
}
const model = reactive<{ title: string; due: unknown }>({ title: 'Book', due: query.get('empty') === 'on' ? null : value })
const rules = query.get('required') === 'on' ? [{ required: true }] : []
const form = ref<InstanceType<typeof IForm>>()
const failed = ref<unknown[]>([])
const textErrors = ref<string[]>([])
const posted = computed(() => ([] as string[]).concat((model.due as string | string[] | null) ?? []))
const send = (values: unknown) => void fetch('/behaviour-sent', { method: 'POST', body: JSON.stringify(values) })
Object.assign(window, {
  typed: {
    failed: () => JSON.parse(JSON.stringify(failed.value)),
    textErrors: () => [...textErrors.value],
    model: () => JSON.parse(JSON.stringify(model)),
    validate: () => form.value!.validate().then((values) => ({ values }), ({ errorFields }) => ({ errorFields })),
    clearValidate: () => form.value!.clearValidate(),
    resetFields: () => form.value!.resetFields(),
  },
})
</script>

<template>
  <!-- The buttons stand over the picker, or its open panel would cover them. -->
  <form v-if="native" action="/behaviour-sent" target="sink">
    <p><button type="submit">Save</button> <button type="submit" formnovalidate>Draft</button> <button type="reset">Reset</button></p>
    <label>Title <input v-model="model.title" name="title" /></label>
    <component :is="is" v-model="model.due" v-bind="attrs" aria-label="Due" @text-error="textErrors.push($event)" />
    <input v-for="(one, i) in posted" :key="i" type="hidden" name="due" :value="one" />
  </form>
  <div v-else-if="query.get('form') === 'none'">
    <p><button type="button" @click="send(model)">Save</button></p>
    <component :is="is" v-model="model.due" v-bind="attrs" aria-label="Due" @text-error="textErrors.push($event)" />
  </div>
  <IForm v-else ref="form" :model="model" layout="vertical" @finish="send" @finish-failed="failed.push($event)">
    <p><button type="submit">Save</button> <button type="button" @click="form!.resetFields()">Reset</button></p>
    <IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem>
    <IFormItem label="Due" :name="query.get('name') === 'off' ? undefined : 'due'" :rules="rules">
      <component :is="is" v-model="model.due" v-bind="attrs" aria-label="Due" @text-error="textErrors.push($event)" />
    </IFormItem>
    <button type="submit">Save below</button>
  </IForm>
</template>
