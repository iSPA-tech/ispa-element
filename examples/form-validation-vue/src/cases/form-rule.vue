<!-- Rules in an object of their own. The annotation matters: without it `type: 'number'` widens to `string`, and the `rules` prop refuses it. -->
<script setup lang="ts">
// From the release after 2026.12.22 on, `@ispa-tech/element-vue` exports `FormRule` too.
import type { FormRule } from '@ispa-tech/element-core'

import { IButton, IForm, IFormItem, IInput, IInputNumber } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

const model = reactive({ title: '', price: null as number | null })
const saved = ref('')

// The key is the `name` of the form item; a nested name is written 'address.city'.
const rules: Record<string, FormRule[]> = {
  title: [
    { required: true, whitespace: true, message: 'Enter a title' },
    { max: 20, message: 'At most 20 characters' },
  ],
  price: [{ required: true, type: 'number', min: 1 }],
}
</script>

<template>
  <i-form name="rule" :model="model" :rules="rules" layout="vertical" @submit="saved = ''" @finish="(values) => (saved = JSON.stringify(values))">
    <i-form-item label="Title" name="title"><i-input v-model="model.title" /></i-form-item>
    <i-form-item label="Price" name="price"><i-input-number v-model="model.price" /></i-form-item>
    <i-button native-type="submit" variant="primary">Save</i-button>
  </i-form>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
