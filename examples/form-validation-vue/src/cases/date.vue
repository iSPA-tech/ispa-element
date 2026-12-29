<!-- A date from a picker. With `value-format` the model holds a text; without it, a dayjs object (narrow that one with `dayjs.isDayjs(value)`). -->
<script setup lang="ts">
// From the release after 2026.12.22 on, `@ispa-tech/element-vue` exports `FormRule` too.
import type { FormRule } from '@ispa-tech/element-core'

import { IButton, IDatePicker, IForm, IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { toDay } from '../narrow'

const model = reactive({ delivery: null as string | null, birthday: '' })
const saved = ref('')

const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0))
const rules: Record<string, FormRule[]> = {
  delivery: [
    { required: true, message: 'Choose a delivery date' },
    {
      validator: (_rule, value) => {
        const day = toDay(value)
        if (!day) return true // Empty: the rule above speaks.
        return day >= startOfToday() || new Error('The delivery cannot be in the past')
      },
    },
  ],
  // `type: 'date'` alone is not enough for a typed text: it takes what `new Date()` can read, so 2026-02-31 becomes a day of March.
  birthday: [{ validator: (_rule, value) => value === '' || toDay(value) !== undefined || new Error('Enter a real date as YYYY-MM-DD') }],
}
</script>

<template>
  <i-form name="date" :model="model" :rules="rules" layout="vertical" @submit="saved = ''" @finish="(values) => (saved = JSON.stringify(values))">
    <i-form-item label="Delivery" name="delivery"><i-date-picker v-model="model.delivery" value-format="YYYY-MM-DD" /></i-form-item>
    <i-form-item label="Birthday" name="birthday"><i-input v-model="model.birthday" placeholder="YYYY-MM-DD" /></i-form-item>
    <i-button native-type="submit" variant="primary">Save</i-button>
  </i-form>
  <p v-if="saved" role="status" class="mt-4 text-sm">Saved: {{ saved }}</p>
</template>
