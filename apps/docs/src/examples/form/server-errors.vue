<script setup lang="ts">
import type { IForm } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

const model = reactive({ title: 'Dune', address: { city: '' }, copies: [{ id: 1, code: 'A-1' }, { id: 2, code: 'A-2' }] })
const rules = { title: [{ required: true, message: 'Enter a title' }] }
const form = ref<InstanceType<typeof IForm>>()
const saving = ref(false)
const notice = ref('')

/** Stands for `fetch('/books', { method: 'POST', body: JSON.stringify(values) })` and a Laravel answer: 422 with the errors, or 200. */
async function send(values: Record<string, unknown>) {
  await new Promise((resolve) => setTimeout(resolve, 300))
  const { title, copies } = values as { title: string; copies: Array<{ code: string }> }
  const errors: Record<string, string[]> = {}
  if (title === 'Dune') errors.title = ['This title is already taken.', 'Choose another title or edit the book that exists.']
  if (copies[1]?.code === 'A-2') errors['copies.1.code'] = ['Copy A-2 belongs to another book.']
  if (Object.keys(errors).length) errors.budget = ['The budget of this month is spent.']
  return Object.keys(errors).length ? { status: 422, body: { message: 'The given data was invalid.', errors } } : { status: 200, body: { errors } }
}

async function save(values: Record<string, unknown>) {
  if (saving.value) return
  saving.value = true
  notice.value = ''
  try {
    const answer = await send(values)
    if (answer.status !== 422) return void (notice.value = 'Saved')
    // `values` is the object of `finish` itself, so the form knows which submit is answered.
    const { unknown, stale } = form.value!.setFieldErrors(answer.body.errors, values)
    const messages = Object.values(unknown).flat()
    if (Object.keys(stale).length) messages.push('The form changed while it was saved, and it was not saved. Please save again.')
    notice.value = messages.join(' ')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="max-w-xl space-y-4 p-6">
    <p class="text-sm text-ink-muted">The server refuses this book: its messages stand at their fields, and each goes when its field is edited.</p>
    <i-form ref="form" :model="model" :rules="rules" layout="vertical" name="book" @finish="save">
      <i-form-item label="Title" name="title"><i-input v-model="model.title" data-testid="title" /></i-form-item>
      <i-form-item label="City" :name="['address', 'city']"><i-input v-model="model.address.city" data-testid="city" /></i-form-item>
      <i-form-item v-for="(copy, i) in model.copies" :key="copy.id" :label="`Copy ${copy.id}`" :name="['copies', i, 'code']">
        <i-input v-model="copy.code" :data-testid="`copy-${copy.id}`" />
      </i-form-item>
      <i-button native-type="submit" variant="primary" size="base" :loading="saving" data-testid="save">Save</i-button>
    </i-form>
    <p role="status" class="text-sm text-ink-muted" data-testid="notice">{{ notice }}</p>
  </div>
</template>
