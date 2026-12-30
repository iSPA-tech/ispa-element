<!-- What only the server knows, after `finish`. `setFieldErrors` of the form shows a refusal at its field. -->
<script setup lang="ts">
import { IAlert, IButton, IForm, IFormItem, IInput, type FormRule } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { FieldsRefused, saveAccount } from '../fake-server'

const model = reactive({ email: '', name: '' })
const saved = ref('')
const failure = ref('')
const saving = ref(false)
const form = ref<InstanceType<typeof IForm>>()

const rules: Record<string, FormRule[]> = {
  email: [{ required: true }, { type: 'email' }],
  name: [{ required: true }],
}

async function save(values: Record<string, unknown>) {
  // The form takes the next submit at any time: a second press while the request runs is for the page to stop.
  if (saving.value) return
  saving.value = true
  saved.value = failure.value = ''
  try {
    await saveAccount(values)
    saved.value = JSON.stringify(values)
  } catch (error) {
    if (error instanceof FieldsRefused) {
      // The form focuses the first field and drops a message when its value changes. `values` is the object of `finish` itself, no copy.
      const result = form.value?.setFieldErrors(error.fields, values)
      // What no field shows has to be told here.
      const late = !result || Object.keys(result.stale).length > 0
      failure.value = [...(late ? ['The form changed while it was saved. Save again.'] : []), ...Object.values(result?.unknown ?? {}).flat()].join(' ')
    } else failure.value = 'The account was not saved. Please try again.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <i-form ref="form" name="server" :model="model" :rules="rules" layout="vertical" @finish="save">
    <i-alert v-if="failure" variant="danger" :message="failure" class="mb-4" />
    <i-form-item label="Email" name="email" extra="Try used@example.com">
      <i-input v-model="model.email" />
    </i-form-item>
    <i-form-item label="Name" name="name"><i-input v-model="model.name" /></i-form-item>
    <i-button native-type="submit" variant="primary" :loading="saving">Save</i-button>
  </i-form>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
