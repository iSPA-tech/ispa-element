<script setup lang="ts">
// Show the field errors of a 422 answer in a form, with the public API of 2026.12.22.
import { IAlert, IButton, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { nextTick, reactive, ref } from 'vue'

type Values = { name: string; email: string }
/** The body of a Laravel 422 answer. */
type Invalid = { message?: string; errors?: Record<string, string[]> }

const props = defineProps<{ save: (values: Values) => Promise<unknown> }>()

const model = reactive<Values>({ name: '', email: '' })
const rules = {
  name: [{ required: true, message: 'Enter a name.' }],
  email: [{ required: true, message: 'Enter an email address.' }],
}
/** One message per field, with the value it is about: an edited value makes it stale. */
const server = ref<Record<string, { value: string; message: string }>>({})
const summary = ref('')
const saved = ref(false)
const saving = ref(false)
const box = ref<HTMLElement>()

const serverError = (field: keyof Values) => (server.value[field]?.value === model[field] ? server.value[field].message : undefined)

async function submit() {
  if (saving.value) return
  saving.value = true
  saved.value = false
  summary.value = ''
  server.value = {}
  const sent: Values = { ...model }
  try {
    await props.save(sent)
    saved.value = true
  } catch (error) {
    const body = error as Invalid
    const fields = Object.entries(body.errors ?? {})
    server.value = Object.fromEntries(fields.map(([field, list]) => [field, { value: sent[field as keyof Values], message: list[0] ?? '' }]))
    // Errors of fields that are not on screen would be invisible, so they join the summary.
    const hidden = fields.filter(([field]) => !(field in model)).map(([, list]) => list[0])
    summary.value = [fields.length ? 'Check the marked fields.' : (body.message ?? 'Saving failed.'), ...hidden].join(' ')
    await nextTick()
    box.value?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div ref="box">
    <IForm :model="model" :rules="rules" layout="vertical" @finish="submit">
      <IAlert v-if="summary" variant="danger" :message="summary" class="mb-4" />
      <IFormItem label="Name" name="name" :validate-status="serverError('name') ? 'error' : undefined" :help="serverError('name')">
        <IInput v-model="model.name" />
      </IFormItem>
      <IFormItem label="Email" name="email" :validate-status="serverError('email') ? 'error' : undefined" :help="serverError('email')">
        <IInput v-model="model.email" type="email" />
      </IFormItem>
      <IButton native-type="submit" variant="primary" :loading="saving">Save</IButton>
      <p role="status" class="mt-2 text-sm text-success">{{ saved ? 'Saved.' : '' }}</p>
    </IForm>
  </div>
</template>
