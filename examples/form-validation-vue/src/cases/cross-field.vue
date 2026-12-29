<!-- A rule that depends on another field. The rule reads the model; the page checks the field again when the other one changes. -->
<script setup lang="ts">
// From the release after 2026.12.22 on, `@ispa-tech/element-vue` exports `FormRule` too.
import type { FormRule } from '@ispa-tech/element-core'

import { IButton, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive, ref, watch } from 'vue'

const model = reactive({ password: '', repeat: '' })
const saved = ref('')
const form = ref<InstanceType<typeof IForm>>()

const rules: Record<string, FormRule[]> = {
  password: [{ required: true }, { min: 8 }],
  repeat: [
    { required: true, message: 'Repeat the password' },
    // `value` is unknown and stays so: `===` needs no type.
    { validator: (_rule, value) => value === '' || value === model.password || new Error('The passwords are not the same') },
  ],
}

// A rule runs for its own field only. One direction is enough: a rule of each field that checks the other one goes round in
// circles, until the form stops it.
watch(() => model.password, () => {
  if (model.repeat) form.value?.validate(['repeat']).catch(() => {}) // The field shows the message; nothing more to do here.
})
</script>

<template>
  <i-form ref="form" name="cross" :model="model" :rules="rules" layout="vertical" @submit="saved = ''" @finish="saved = 'yes'">
    <i-form-item label="Password" name="password"><i-input v-model="model.password" type="password" autocomplete="new-password" /></i-form-item>
    <i-form-item label="Repeat" name="repeat"><i-input v-model="model.repeat" type="password" autocomplete="new-password" /></i-form-item>
    <i-button native-type="submit" variant="primary">Save</i-button>
  </i-form>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
