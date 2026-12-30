<!-- A validator that asks a server. Reject (throw) to refuse; the reason is the message. A promise that RESOLVES passes, also with `false`. -->
<script setup lang="ts">
// From the release after 2026.12.22 on, `@ispa-tech/element-vue` exports `FormRule` too.
import type { FormRule } from '@ispa-tech/element-core'

import { IButton, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { nameTaken } from '../fake-server'
import { isText } from '../narrow'

const model = reactive({ user: '' })
const saved = ref('')
const requests = ref(0)

// The form checks a field more than once: on blur, on submit, and again when a value changed during the submit. It ignores
// the answer of a check that a newer one of the same field replaced, but it does not stop the request and gives the validator
// no signal. So keep the answer for each value. Do not abort the older request instead: a submit may still wait for it, and
// would take the abort for a refusal.
const answers = new Map<string, Promise<boolean>>()
function isTaken(name: string): Promise<boolean> {
  const known = answers.get(name)
  if (known) return known
  requests.value++
  const answer = nameTaken(name)
  answers.set(name, answer)
  answer.catch(() => answers.delete(name)) // A failed request may be tried again.
  return answer
}

const rules: Record<string, FormRule[]> = {
  user: [
    { required: true, message: 'Enter a user name' },
    {
      validator: async (_rule, value) => {
        if (!isText(value) || value === '') return
        const taken = await isTaken(value).catch(() => {
          throw new Error('The name could not be checked. Please try again.')
        })
        if (taken) throw new Error('This name is taken')
      },
    },
  ],
}
</script>

<template>
  <!-- `validate-first` runs the rules in order and stops at the first refusal, so the server is not asked about a refused value. -->
  <i-form name="async" :model="model" :rules="rules" layout="vertical" @submit="saved = ''" @finish="(values) => (saved = JSON.stringify(values))">
    <i-form-item label="User name" name="user" validate-first extra="Try taken, slow or offline"><i-input v-model="model.user" /></i-form-item>
    <i-button native-type="submit" variant="primary">Save</i-button>
  </i-form>
  <p class="mt-4 text-sm">Requests: <span data-testid="requests">{{ requests }}</span></p>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
