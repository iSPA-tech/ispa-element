<!-- A number that must be given. An empty `i-input-number` holds `null`, which `required` refuses. 0 is a value and passes; say `min: 1` when it should not. -->
<script setup lang="ts">
// From the release after 2026.12.22 on, `@ispa-tech/element-vue` exports `FormRule` too.
import type { FormRule } from '@ispa-tech/element-core'

import { IButton, IForm, IFormItem, IInput, IInputNumber } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { isText } from '../narrow'

const model = reactive({ stock: null as number | null, quantity: null as number | null, year: '' })
const saved = ref('')

const rules: Record<string, FormRule[]> = {
  // `type: 'number'` is needed: a rule with `min` or `max` and no type expects a text, and refuses a number ("is not a string").
  stock: [{ required: true, type: 'number', message: 'Enter the stock, 0 if there is none' }],
  quantity: [{ required: true, type: 'integer', min: 1, max: 99 }],
  // A text field holds a string, also when it looks like a number, so `type: 'number'` refuses it. Read the number yourself.
  year: [
    { required: true },
    {
      validator: (_rule, value) => {
        if (!isText(value) || value === '') return true // The rule above speaks about an empty field.
        return (/^\d{4}$/.test(value) && Number(value) >= 1900) || new Error('Enter a year from 1900 on')
      },
    },
  ],
}
</script>

<template>
  <i-form name="number" :model="model" :rules="rules" layout="vertical" @submit="saved = ''" @finish="(values) => (saved = JSON.stringify(values))">
    <i-form-item label="Stock" name="stock"><i-input-number v-model="model.stock" /></i-form-item>
    <i-form-item label="Quantity" name="quantity"><i-input-number v-model="model.quantity" /></i-form-item>
    <i-form-item label="Year" name="year"><i-input v-model="model.year" inputmode="numeric" /></i-form-item>
    <i-button native-type="submit" variant="primary">Save</i-button>
  </i-form>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
