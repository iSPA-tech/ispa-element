<script setup lang="ts">
import { IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

// Checks that take time, so that a submit, a `validate()` and what the person types overlap. Every check waits until the test answers it
// (`window.overlap.answer`); with `?delay=150` it answers by itself after that time, and refuses the value "taken".
// `?split` lets the slow check of the title run on change and its required rule on blur; else all rules run on blur, the default.
// `?timeout=300` limits how long a submit waits, with an internal prop that is not public API. `?pair` adds a password and its confirmation, whose rule reads the password; both answer at once.
// `?loop` lets the rules of that pair validate each other for ever, each after a while; `?writes` lets the rule of the confirmation write the password.
const query = new URLSearchParams(location.search)
const delay = Number(query.get('delay'))
const timeout = Number(query.get('timeout')) || undefined
const pair = query.has('pair')
const model = reactive({ title: 'a', note: 'b', memo: 'm', ...(pair ? { password: 'x', confirm: 'x' } : {}) })
const form = ref<InstanceType<typeof IForm>>()
const shown = ref(true)

type Check = { value: unknown; answer: (error?: string) => void }
const checks: Record<string, Check[]> = { title: [], note: [] }
const events: Array<[string, unknown]> = []
/** When each event came and when each check started, in milliseconds. */
const times: { events: number[]; checks: number[] } = { events: [], checks: [] }
const log = (name: string, payload: unknown) => {
  events.push([name, JSON.parse(JSON.stringify(payload))])
  times.events.push(performance.now())
}
const slow = (field: string) => ({
  ...(field === 'title' && query.has('split') ? { trigger: 'change' } : {}),
  validator: (_rule: unknown, value: unknown) =>
    new Promise<void>((resolve, reject) => {
      const answer = (error?: string) => (error ? reject(error) : resolve())
      checks[field]!.push({ value, answer })
      times.checks.push(performance.now())
      if (delay) setTimeout(() => answer(value === 'taken' ? 'Taken' : undefined), delay)
    }),
})
const titleRules = [{ required: true, message: 'Needed' }, slow('title')]
const noteRules = [{ required: true, message: 'Needed' }, slow('note')]
const later = () => new Promise((resolve) => setTimeout(resolve, 1))
const validates = (field: string) => ({ validator: async () => (await later(), void form.value!.validate([field]).catch(() => {})) })
const confirmRules = query.has('loop')
  ? [validates('password')]
  : query.has('writes')
    ? [{ validator: async () => (await later(), void (model.password = 'weak')) }]
    : [{ validator: (_rule: unknown, value: unknown) => value === model.password || new Error('Differs') }]
const passwordRules = query.has('loop') ? [validates('confirm')] : [{ validator: (_rule: unknown, value: unknown) => value !== 'weak' || new Error('Too weak') }]

Object.assign(window, {
  overlap: {
    model, events, times, checks,
    form: () => form.value,
    unmount: () => void (shown.value = false),
  },
})
</script>

<template>
  <IForm v-if="shown" ref="form" :model="model" :submit-timeout="timeout" layout="vertical" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
    <IFormItem label="Title" name="title" :rules="titleRules"><IInput v-model="model.title" /></IFormItem>
    <IFormItem label="Note" name="note" :rules="noteRules"><IInput v-model="model.note" /></IFormItem>
    <IFormItem label="Memo" name="memo"><IInput v-model="model.memo" /></IFormItem>
    <template v-if="pair">
      <IFormItem label="Password" name="password" :rules="passwordRules"><IInput v-model="model.password" /></IFormItem>
      <IFormItem label="Confirm" name="confirm" :rules="confirmRules"><IInput v-model="model.confirm" /></IFormItem>
    </template>
    <button type="submit">Save</button>
  </IForm>
  <button type="button">Elsewhere</button>
</template>
