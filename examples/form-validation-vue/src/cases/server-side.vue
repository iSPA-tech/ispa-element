<!-- What only the server knows, after `finish`. The form has no method that takes errors from a server; the page shows them with `help` and `validate-status` of the form item. -->
<script setup lang="ts">
// From the release after 2026.12.22 on, `@ispa-tech/element-vue` exports `FormRule` too.
import type { FormRule } from '@ispa-tech/element-core'

import { IAlert, IButton, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { nextTick, reactive, ref, watch } from 'vue'
import { FieldsRefused, saveAccount } from '../fake-server'

const model = reactive({ email: '', name: '' })
const saved = ref('')
const failure = ref('')
const saving = ref(false)
const refused = ref<Record<string, string>>({})

const rules: Record<string, FormRule[]> = {
  email: [{ required: true }, { type: 'email' }],
  name: [{ required: true }],
}

// `help` hides the messages of the rules, so the refusal must go as soon as its value changes.
watch(() => model.email, () => delete refused.value.email)
watch(() => model.name, () => delete refused.value.name)

async function save(values: Record<string, unknown>) {
  // The form takes the next submit at any time: a second press while the request runs is for the page to stop.
  if (saving.value) return
  saving.value = true
  saved.value = failure.value = ''
  refused.value = {}
  try {
    await saveAccount(values)
    saved.value = JSON.stringify(values)
  } catch (error) {
    if (error instanceof FieldsRefused) {
      refused.value = { ...error.fields }
      await nextTick()
      // The form moves the focus for its own rules only, and its error summary does not list these. The id is <form name>_<field name>.
      document.getElementById(`server_${Object.keys(error.fields)[0]}`)?.focus()
    } else failure.value = 'The account was not saved. Please try again.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <i-form name="server" :model="model" :rules="rules" layout="vertical" @finish="save">
    <i-alert v-if="failure" variant="danger" :message="failure" class="mb-4" />
    <i-form-item label="Email" name="email" :help="refused.email" :validate-status="refused.email ? 'error' : undefined" extra="Try used@example.com">
      <i-input v-model="model.email" />
    </i-form-item>
    <i-form-item label="Name" name="name" :help="refused.name" :validate-status="refused.name ? 'error' : undefined"><i-input v-model="model.name" /></i-form-item>
    <i-button native-type="submit" variant="primary" :loading="saving">Save</i-button>
  </i-form>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
