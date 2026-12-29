<!-- A validator that answers at once: `true` passes; `false`, an Error or a list of errors fails. Returning nothing without calling the callback leaves the form waiting for ever. -->
<script setup lang="ts">
// From the release after 2026.12.22 on, `@ispa-tech/element-vue` exports `FormRule` too.
import type { FormRule } from '@ispa-tech/element-core'

import { IButton, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { isText } from '../narrow'

const model = reactive({ slug: '', tags: '' })
const saved = ref('')

/** One function for one rule can be shared by forms and tested without them. */
const slugRule: FormRule = {
  validator: (_rule, value) => {
    if (!isText(value) || value === '') return new Error('Enter an address')
    if (value !== value.toLowerCase()) return new Error('Use small letters only')
    return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value) || new Error('Use letters, digits and single hyphens')
  },
}
const rules: Record<string, FormRule[]> = {
  slug: [slugRule],
  // `false` takes the `message` of the rule.
  tags: [{ message: 'At most 3 tags', validator: (_rule, value) => !isText(value) || value.split(',').length <= 3 }],
}
</script>

<template>
  <i-form name="sync" :model="model" :rules="rules" layout="vertical" @submit="saved = ''" @finish="(values) => (saved = JSON.stringify(values))">
    <i-form-item label="Address" name="slug" required><i-input v-model="model.slug" /></i-form-item>
    <i-form-item label="Tags" name="tags" extra="Separated by commas"><i-input v-model="model.tags" /></i-form-item>
    <i-button native-type="submit" variant="primary">Save</i-button>
  </i-form>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
