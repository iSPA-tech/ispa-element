<!-- A record in a dialog that the server refuses: its messages stand at the fields, also in a list, and never at another row or another record. -->
<script setup lang="ts">
import { IButton, IForm, IFormItem, IInput, IModal } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { request } from '../fake-api'

// Written out because the types of 2026.12.22 and older do not have the method. `InstanceType<typeof IForm>` has it from the next release on.
type ServerErrorForm = { setFieldErrors(errors: Record<string, string[]>, values?: Record<string, unknown>): { unknown: Record<string, string[]>; stale: Record<string, string[]> } }

const book = reactive({ title: 'Dune', copies: [{ id: 1, code: 'A' }, { id: 2, code: 'A' }] })
const form = ref()
const open = ref(false)
const notice = ref('')

async function save(values: Record<string, unknown>) {
  notice.value = ''
  const errors = await request<Record<string, string[]> | null>('save', values, () =>
    (values.title === 'Dune' ? { title: ['Taken', 'Choose another title'], 'copies.1.code': ['Code A is in use'], budget: ['The budget is spent'] } : null))
  if (!errors) return void (open.value = false)
  const { unknown, stale } = (form.value as ServerErrorForm).setFieldErrors(errors, values)
  notice.value = [...Object.values(unknown).flat(), ...Object.keys(stale).map((name) => `late: ${name}`)].join(', ')
}
</script>

<template>
  <main class="p-6"><i-button @click="open = true">Edit book</i-button></main>
  <i-modal v-model="open" title="Book" :footer="null">
    <i-form ref="form" name="book" :model="book" layout="vertical" @finish="save">
      <i-form-item label="Title" name="title" :rules="[{ required: true }]"><i-input v-model="book.title" /></i-form-item>
      <i-form-item v-for="(copy, i) in book.copies" :key="copy.id" :label="`Copy ${copy.id}`" :name="['copies', i, 'code']"><i-input v-model="copy.code" /></i-form-item>
      <p role="status">{{ notice }}</p>
      <i-button @click="book.copies.shift()">Remove first copy</i-button>
      <i-button native-type="submit" variant="primary">Save</i-button>
    </i-form>
  </i-modal>
</template>
