<script setup lang="ts">
// Show the field errors of a 422 answer in a form. Needs `setFieldErrors` of the form: the release after 2026.12.22.
import { IAlert, IButton, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

type Values = { name: string; email: string }
/** The body of a Laravel 422 answer. */
type Invalid = { message?: string; errors?: Record<string, string[]> }

const props = defineProps<{ save: (values: Values) => Promise<unknown> }>()

const model = reactive<Values>({ name: '', email: '' })
const rules = {
  name: [{ required: true, message: 'Enter a name.' }],
  email: [{ required: true, message: 'Enter an email address.' }],
}
const form = ref<InstanceType<typeof IForm>>()
const summary = ref('')
const saved = ref(false)
const saving = ref(false)

/** `values` is the object of `finish`. The form knows by it which submit is answered, so hand over the object itself and no copy. */
async function submit(values: Record<string, unknown>) {
  if (saving.value) return
  saving.value = true
  saved.value = false
  summary.value = ''
  try {
    await props.save(values as Values)
    saved.value = true
  } catch (error) {
    const { message, errors } = (error ?? {}) as Invalid
    if (!errors) return void (summary.value = message ?? 'Saving failed.')
    // The form shows each message at its field, drops it when the value changes, and focuses the first one. It is gone when a dialog removed it.
    const result = form.value?.setFieldErrors(errors, values)
    // What it does not show has to be told here: errors without a field, and those that came after an edit.
    const hidden = Object.values(result?.unknown ?? {}).flat()
    const late = !result || Object.keys(result.stale).length > 0
    summary.value = [late ? 'The form changed while it was saved. Save again.' : 'Check the marked fields.', ...hidden].join(' ')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <IForm ref="form" :model="model" :rules="rules" layout="vertical" @finish="submit">
    <IAlert v-if="summary" variant="danger" :message="summary" class="mb-4" />
    <IFormItem label="Name" name="name"><IInput v-model="model.name" /></IFormItem>
    <IFormItem label="Email" name="email"><IInput v-model="model.email" type="email" /></IFormItem>
    <IButton native-type="submit" variant="primary" :loading="saving">Save</IButton>
    <p role="status" class="mt-2 text-sm text-success">{{ saved ? 'Saved.' : '' }}</p>
  </IForm>
</template>
