<!-- More than one message. All rules of a field run and all messages show; `validate-first` stops at the first. One validator can also return a list. A `warningOnly` rule speaks but does not refuse. -->
<script setup lang="ts">
// From the release after 2026.12.22 on, `@ispa-tech/element-vue` exports `FormRule` too.
import type { FormRule } from '@ispa-tech/element-core'

import { IButton, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { isText } from '../narrow'

const model = reactive({ password: 'abc', code: 'abc', iban: 'x 1', nickname: 'Al' })
const saved = ref('')

const three: FormRule[] = [
  { min: 8, message: 'At least 8 characters' },
  { pattern: /[A-Z]/, message: 'One capital letter' },
  { pattern: /\d/, message: 'One digit' },
]
const rules: Record<string, FormRule[]> = {
  password: three,
  code: three,
  iban: [
    {
      validator: (_rule, value) => {
        if (!isText(value)) return new Error('Enter the account number')
        const errors: string[] = []
        if (/\s/.test(value)) errors.push('Leave the spaces out')
        if (value.length < 15) errors.push('The number is too short')
        return errors.length ? errors : true
      },
    },
  ],
  nickname: [{ min: 3, warningOnly: true, message: 'Short names are hard to find' }],
}
</script>

<template>
  <!-- `error-summary` lists the first message of each field above the form after a failed submit. -->
  <i-form name="many" :model="model" :rules="rules" layout="vertical" error-summary @submit="saved = ''" @finish="saved = 'yes'">
    <i-form-item label="Password" name="password"><i-input v-model="model.password" /></i-form-item>
    <i-form-item label="Code" name="code" validate-first><i-input v-model="model.code" /></i-form-item>
    <i-form-item label="Account" name="iban"><i-input v-model="model.iban" /></i-form-item>
    <i-form-item label="Nickname" name="nickname"><i-input v-model="model.nickname" /></i-form-item>
    <i-button native-type="submit" variant="primary">Save</i-button>
  </i-form>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
