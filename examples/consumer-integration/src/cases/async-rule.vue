<!-- A rule that asks the server: the code must be free. It is checked when the field is left and again on Save. -->
<script setup lang="ts">
import { IButton, IForm, IFormItem, IInput, IInputNumber } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { request } from '../fake-api'

const model = reactive({ code: '', uses: undefined as number | undefined })
const saving = ref(false)
const free = async (_rule: unknown, value: unknown) => {
  if (value && !(await request('check', { code: value }, () => value !== 'TAKEN'))) throw new Error(`${value} is taken`)
}
const rules = { code: [{ required: true, message: 'Enter a code' }, { validator: free }], uses: [{ required: true, message: 'Enter the uses' }] }

async function save() {
  saving.value = true
  await request('save', model, () => null)
  saving.value = false
}
</script>

<template>
  <main class="mx-auto max-w-md p-6">
    <i-form :model="model" :rules="rules" layout="vertical" @finish="save">
      <i-form-item label="Code" name="code"><i-input v-model="model.code" /></i-form-item>
      <i-form-item label="Uses" name="uses"><i-input-number v-model="model.uses" :min="0" /></i-form-item>
      <i-button native-type="submit" variant="primary" :loading="saving">Save</i-button>
    </i-form>
  </main>
</template>
