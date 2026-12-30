<!-- Two different questions. "Was it answered?" is `required`: `null` fails, and `false` is an answer. "Is it ticked?" needs a validator, because `required` lets `false` pass. -->
<script setup lang="ts">
// From the release after 2026.12.22 on, `@ispa-tech/element-vue` exports `FormRule` too.
import type { FormRule } from '@ispa-tech/element-core'

import { IButton, ICheckbox, IForm, IFormItem, IRadioGroup } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

const model = reactive({ gift: null as boolean | null, terms: false })
const saved = ref('')

const YES_NO = [{ label: 'Yes', value: true }, { label: 'No', value: false }]
const rules: Record<string, FormRule[]> = {
  gift: [{ required: true, message: 'Say whether this is a gift' }],
  // Comparing an `unknown` with `true` is safe as it is.
  terms: [{ validator: (_rule, value) => value === true || new Error('Accept the terms to go on') }],
}
</script>

<template>
  <i-form name="boolean" :model="model" :rules="rules" layout="vertical" @submit="saved = ''" @finish="(values) => (saved = JSON.stringify(values))">
    <i-form-item label="Is this a gift?" name="gift"><i-radio-group v-model="model.gift" :options="YES_NO" /></i-form-item>
    <i-form-item name="terms"><i-checkbox v-model="model.terms">I accept the terms</i-checkbox></i-form-item>
    <i-button native-type="submit" variant="primary">Save</i-button>
  </i-form>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
