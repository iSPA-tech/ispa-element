<script setup lang="ts">
// Create and edit a record in one dialog. Unsaved changes are never dropped without a question.
import { IAlert, IButton, IForm, IFormItem, IInput, IModal, ISpin } from '@ispa-tech/element-vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

type Person = { id?: number; name: string; email: string }

const props = defineProps<{
  list: () => Promise<Person[]>
  load: (id: number, signal: AbortSignal) => Promise<Person>
  save: (person: Person) => Promise<unknown>
}>()

const people = ref<Person[]>([])
const open = ref(false)
const editing = ref<number | null>(null)
const draft = ref<Person>({ name: '', email: '' })
const original = ref('')
const state = ref<'loading' | 'failed' | 'ready'>('ready')
const saving = ref(false)
const saveFailed = ref(false)
const asking = ref(false)
const fields = ref<HTMLElement>()
const listError = ref('')
let listRequest = 0
let request = 0
let controller: AbortController | undefined

const dirty = computed(() => open.value && state.value === 'ready' && JSON.stringify(draft.value) !== original.value)
const rules = {
  name: [{ required: true, message: 'Enter a name.' }],
  email: [{ required: true, type: 'email' as const, message: 'Enter an email address.' }],
}

/** A list that does not load is its own failure: after a save, the save is still done. */
async function refresh(problem = 'The list did not load.') {
  const mine = ++listRequest
  listError.value = ''
  try {
    const answer = await props.list()
    if (mine === listRequest) people.value = answer
  } catch {
    if (mine === listRequest) listError.value = problem
  }
}

async function start(id: number | null) {
  const mine = ++request
  controller?.abort()
  controller = new AbortController()
  editing.value = id
  open.value = true
  saveFailed.value = false
  asking.value = false
  state.value = 'loading'
  try {
    const record = id === null ? { name: '', email: '' } : await props.load(id, controller.signal)
    // Another record was opened, or the dialog closed, while this one loaded.
    if (mine !== request) return
    draft.value = { ...record }
    original.value = JSON.stringify(draft.value)
    state.value = 'ready'
    await nextTick()
    // The fields did not exist when the dialog opened, so the focus is moved by hand.
    fields.value?.querySelector('input')?.focus()
  } catch {
    if (mine === request) state.value = 'failed'
  }
}

function close() {
  request++
  controller?.abort()
  asking.value = false
  open.value = false
}

/** Cancel, the close button, Escape and the dark area all come here. */
function requestClose() {
  if (saving.value) return
  if (dirty.value) asking.value = true
  else close()
}

async function submit() {
  if (saving.value) return
  saving.value = true
  saveFailed.value = false
  try {
    await props.save({ ...draft.value })
  } catch {
    // The dialog stays open and keeps what was typed.
    saveFailed.value = true
    return
  } finally {
    saving.value = false
  }
  close()
  await refresh('Saved, but the list did not reload.')
}

const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
  if (dirty.value) event.preventDefault()
}
onMounted(() => {
  window.addEventListener('beforeunload', warnBeforeLeaving)
  void refresh()
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', warnBeforeLeaving)
  controller?.abort()
})
</script>

<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between gap-2">
      <h1 class="text-lg font-semibold">People</h1>
      <IButton variant="primary" @click="start(null)">New person</IButton>
    </div>
    <IAlert v-if="listError" variant="danger" :message="listError">
      <template #action><IButton @click="refresh()">Retry</IButton></template>
    </IAlert>
    <ul class="divide-y divide-border">
      <li v-for="person in people" :key="person.id" class="flex items-center justify-between gap-2 py-2">
        <span class="min-w-0 wrap-break-word">{{ person.name }}</span>
        <IButton :aria-label="`Edit ${person.name}`" @click="start(person.id!)">Edit</IButton>
      </li>
    </ul>

    <IModal :model-value="open" :title="editing === null ? 'New person' : 'Edit person'" :footer="null" destroy-on-close @cancel="requestClose">
      <div v-if="state === 'loading'" class="py-8 text-center" role="status"><ISpin tip="Loading" /></div>
      <div v-else-if="state === 'failed'" class="flex flex-col gap-3">
        <IAlert variant="danger" message="The record did not load." />
        <div class="flex justify-end gap-2">
          <IButton @click="close">Cancel</IButton>
          <IButton variant="primary" @click="start(editing)">Retry</IButton>
        </div>
      </div>
      <IForm v-else :model="draft" :rules="rules" layout="vertical" @finish="submit">
        <IAlert v-if="saveFailed" variant="danger" message="Saving failed. Your changes are still here." class="mb-4" />
        <div ref="fields">
          <IFormItem label="Name" name="name"><IInput v-model="draft.name" /></IFormItem>
          <IFormItem label="Email" name="email"><IInput v-model="draft.email" type="email" /></IFormItem>
        </div>
        <div class="flex justify-end gap-2">
          <IButton @click="requestClose">Cancel</IButton>
          <IButton native-type="submit" variant="primary" :loading="saving">Save</IButton>
        </div>
      </IForm>
    </IModal>

    <IModal :model-value="asking" title="Discard changes?" :width="420" :footer="null" @cancel="asking = false">
      <p>What you typed has not been saved.</p>
      <div class="mt-4 flex justify-end gap-2">
        <IButton @click="asking = false">Keep editing</IButton>
        <IButton danger @click="close">Discard</IButton>
      </div>
    </IModal>
  </section>
</template>
