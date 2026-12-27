<script setup lang="ts">
import { IAlert, IButton, IForm, IFormItem, IInput, IModal, ISelect, ISpin } from '@ispa-tech/element-vue'
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { ClearIcon, RetryIcon, SaveIcon, TrashIcon } from '../icons'
import type { Messages } from '../locales/en'
import { FieldError, type Person, type Role, type Status } from '../types'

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
const draft = reactive<Person>(blank())
const original = ref('')
const state = ref<'loading' | 'failed' | 'ready'>('loading')
const saving = ref(false)
const saveFailed = ref(false)
const serverErrors = ref<Partial<Record<keyof Person, string>>>({})
const asking = ref(false)

let latest = 0
let controller: AbortController | undefined

async function open(id: string) {
  const request = ++latest
  controller?.abort()
  controller = new AbortController()
  state.value = 'loading'
  saveFailed.value = false
  asking.value = false
  serverErrors.value = {}
  try {
    const person = await props.load(id, controller.signal)
    if (request !== latest) return
    Object.assign(draft, person)
    original.value = JSON.stringify(draft)
    state.value = 'ready'
    await nextTick()
    // The dialog opened before the fields existed, so the focus is moved by hand.
    document.getElementById('edit_name')?.focus()
  } catch {
    if (request === latest) state.value = 'failed'
  }
}
watch(
  () => props.recordId,
  (id) => {
    if (id !== null) void open(id)
    else {
      latest++
      controller?.abort()
    }
  },
  { immediate: true },
)
onBeforeUnmount(() => controller?.abort())

// A server message about a value goes away when the value changes.
watch(() => draft.email, () => delete serverErrors.value.email)

const dirty = computed(() => state.value === 'ready' && JSON.stringify(draft) !== original.value)

function requestClose() {
  // While a save runs the answer is still on its way, so the dialog stays.
  if (saving.value) return
  if (dirty.value) asking.value = true
  else props.onClose()
}
function discard() {
  asking.value = false
  props.onClose()
}

async function submit() {
  if (saving.value) return
  saving.value = true
  saveFailed.value = false
  serverErrors.value = {}
  try {
    props.onSaved(await props.save({ ...draft }))
  } catch (error) {
    if (error instanceof FieldError) serverErrors.value = { ...error.fields }
    else saveFailed.value = true
  } finally {
    saving.value = false
  }
}

const rules = computed(() => ({
  name: [{ required: true, whitespace: true, message: props.text.nameRequired }],
  email: [
    { required: true, message: props.text.emailRequired },
    { type: 'email' as const, message: props.text.emailInvalid },
  ],
}))
const roleOptions = computed(() => (Object.keys(props.roles) as Role[]).map((value) => ({ value, label: props.roles[value] })))
const statusOptions = computed(() => (Object.keys(props.statuses) as Status[]).map((value) => ({ value, label: props.statuses[value] })))
const emailError = computed(() => {
  const code = serverErrors.value.email
  return code ? (props.text.errors[code] ?? code) : undefined
})
</script>

<template>
  <i-modal :model-value="recordId !== null" :title="text.title" :footer="null" destroy-on-close @cancel="requestClose" @after-close="onAfterClose?.()">
    <div v-if="state === 'loading'" class="py-8 text-center" role="status">
      <i-spin :tip="text.loading" />
    </div>

    <template v-else-if="state === 'failed'">
      <i-alert variant="danger" :message="text.loadFailed" />
      <div class="mt-4 flex flex-wrap justify-end gap-2">
        <i-button :icon="ClearIcon" @click="requestClose">{{ text.cancel }}</i-button>
        <i-button variant="primary" :icon="RetryIcon" data-test="load-retry" @click="open(recordId!)">{{ text.retry }}</i-button>
      </div>
    </template>

    <i-form v-else name="edit" :model="draft" :rules="rules" layout="vertical" @finish="submit">
      <i-alert v-if="saveFailed" variant="danger" :message="text.saveFailed" class="mb-4">
        <template #action>
          <i-button native-type="submit" :icon="RetryIcon" :loading="saving" data-test="save-retry">{{ text.retry }}</i-button>
        </template>
      </i-alert>
      <i-form-item :label="text.name" name="name">
        <i-input v-model="draft.name" :readonly="saving" autocomplete="off" />
      </i-form-item>
      <i-form-item :label="text.email" name="email" :help="emailError" :validate-status="emailError ? 'error' : undefined">
        <i-input v-model="draft.email" type="email" :readonly="saving" autocomplete="off" />
      </i-form-item>
      <i-form-item :label="text.role" name="role">
        <i-select v-model="draft.role" :options="roleOptions" :disabled="saving" />
      </i-form-item>
      <i-form-item :label="text.status" name="status">
        <i-select v-model="draft.status" :options="statusOptions" :disabled="saving" />
      </i-form-item>
      <div class="flex flex-wrap justify-end gap-2">
        <i-button :icon="ClearIcon" data-test="cancel" @click="requestClose">{{ text.cancel }}</i-button>
        <i-button native-type="submit" variant="primary" :icon="SaveIcon" :loading="saving" data-test="save">{{ text.save }}</i-button>
      </div>
    </i-form>
  </i-modal>

  <i-modal :model-value="asking" :title="text.discardTitle" :width="420" :footer="null" @cancel="asking = false">
    <p>{{ text.discardBody }}</p>
    <div class="mt-4 flex flex-wrap justify-end gap-2">
      <i-button data-test="keep" @click="asking = false">{{ text.keep }}</i-button>
      <i-button danger :icon="TrashIcon" data-test="discard" @click="discard">{{ text.discard }}</i-button>
    </div>
  </i-modal>
</template>
