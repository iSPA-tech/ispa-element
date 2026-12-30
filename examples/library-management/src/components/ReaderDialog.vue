<script setup lang="ts">
import { IFormItem, IInput } from '@ispa-tech/element-vue'
import { reactive } from 'vue'
import { api } from '../api'
import type { ReaderRow } from '../data/api'
import { CARD_PATTERN, EMAIL_PATTERN } from '../domain/rules'
import type { ReaderInput } from '../domain/types'
import RecordDialog from './RecordDialog.vue'

/** `null` adds a reader. */
const props = defineProps<{ readerId: string | null }>()
defineEmits<{ saved: [reader: ReaderRow]; close: [] }>()

const model = reactive<ReaderInput>({ name: '', email: '', card: '' })
async function load() {
  // The next free card number is offered; a printed card with another number can be typed or scanned over it.
  if (props.readerId === null) return { card: await api.nextCard() }
  const found = await api.reader(props.readerId)
  if (!found) return null
  const { name, email, card } = found.reader
  return { name, email, card }
}

const rules = {
  name: [{ required: true, whitespace: true, message: 'Enter the name' }],
  email: [
    { required: true, message: 'Enter the email' },
    { pattern: EMAIL_PATTERN, message: 'Enter an address like name@example.org' },
  ],
  card: [
    { required: true, message: 'Enter the card number' },
    { pattern: CARD_PATTERN, message: 'A card number is LD- and 4 to 6 digits' },
  ],
}
</script>

<template>
  <RecordDialog
    v-slot="{ field }"
    :title="readerId === null ? 'Add reader' : 'Edit reader'"
    noun="reader"
    :model="model"
    :rules="rules"
    :fields="['name', 'email', 'card']"
    :load="load"
    :save="(values: ReaderInput) => api.saveReader(readerId, values)"
    @saved="$emit('saved', $event)"
    @close="$emit('close')"
  >
    <i-form-item class="sm:col-span-2" label="Name" name="name" required v-bind="field('name')">
      <i-input v-model="model.name" autocomplete="off" />
    </i-form-item>
    <i-form-item label="Email" name="email" required validate-first v-bind="field('email')">
      <i-input v-model="model.email" inputmode="email" autocomplete="off" />
    </i-form-item>
    <i-form-item label="Card number" name="card" required validate-first v-bind="field('card')">
      <i-input v-model="model.card" autocomplete="off" />
    </i-form-item>
  </RecordDialog>
</template>
