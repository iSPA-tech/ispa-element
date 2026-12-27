<script setup lang="ts">
import { IFormItem, IInput, ISelect } from '@ispa-tech/element-vue'
import { computed } from 'vue'
import type { Messages } from '../locales/en'
import { FieldError, type Person, type Role, type Status } from '../types'
import RecordDialog from './RecordDialog.vue'

const props = defineProps<{
  /** The record to edit. `null` keeps the dialog closed. */
  recordId: string | null
  roles: Messages['roles']
  statuses: Messages['statuses']
  text: Messages['edit']
  load: (id: string, signal: AbortSignal) => Promise<Person>
  save: (person: Person) => Promise<Person>
  onClose: () => void
  onSaved: (person: Person) => void
  /** Runs once the dialog has left the screen. Use it to put the focus back. */
  onAfterClose?: () => void
}>()

const blank = (): Person => ({ id: '', name: '', email: '', role: 'viewer', status: 'active', joined: '' })
const rules = computed(() => ({
  name: [{ required: true, whitespace: true, message: props.text.nameRequired }],
  email: [
    { required: true, message: props.text.emailRequired },
    { type: 'email' as const, message: props.text.emailInvalid },
  ],
}))
const readError = (error: unknown) => (error instanceof FieldError ? { fields: error.fields } : undefined)
const errorText = (code?: string) => (code ? (props.text.errors[code] ?? code) : undefined)
const roleOptions = computed(() => (Object.keys(props.roles) as Role[]).map((value) => ({ value, label: props.roles[value] })))
const statusOptions = computed(() => (Object.keys(props.statuses) as Status[]).map((value) => ({ value, label: props.statuses[value] })))
</script>

<template>
  <record-dialog
    :open="recordId !== null"
    :record-id="recordId"
    :title="text.title"
    name="edit"
    :text="text"
    :blank="blank"
    :load="(id, signal) => load(String(id), signal)"
    :save="save"
    :rules="() => rules"
    :read-error="readError"
    :on-close="onClose"
    :on-saved="onSaved"
    :on-after-close="onAfterClose"
  >
    <template #default="{ draft, saving, errors }">
      <i-form-item :label="text.name" name="name">
        <i-input v-model="draft.name" :readonly="saving" autocomplete="off" />
      </i-form-item>
      <i-form-item :label="text.email" name="email" :help="errorText(errors.email)" :validate-status="errors.email ? 'error' : undefined">
        <i-input v-model="draft.email" type="email" :readonly="saving" autocomplete="off" />
      </i-form-item>
      <i-form-item :label="text.role" name="role">
        <i-select v-model="draft.role" :options="roleOptions" :disabled="saving" />
      </i-form-item>
      <i-form-item :label="text.status" name="status">
        <i-select v-model="draft.status" :options="statusOptions" :disabled="saving" />
      </i-form-item>
    </template>
  </record-dialog>
</template>
