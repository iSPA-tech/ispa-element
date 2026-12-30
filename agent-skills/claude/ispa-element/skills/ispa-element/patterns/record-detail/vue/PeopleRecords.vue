<script setup lang="ts">
// A table and one dialog for a record: view, edit, delete. The focus stays in the table when the row is gone.
import { IAlert, IButton, IForm, IFormItem, IInput, IModal, IPopconfirm, ITable } from '@ispa-tech/element-vue'
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue'

type Person = { id: number; name: string; email: string }

const props = defineProps<{
  list: () => Promise<Person[]>
  save: (person: Person) => Promise<unknown>
  remove: (id: number) => Promise<unknown>
}>()

const columns = [
  { title: 'Name', dataIndex: 'name' },
  { title: 'Details', key: 'open' },
]
const rules = {
  name: [{ required: true, message: 'Enter a name.' }],
  email: [{ required: true, type: 'email' as const, message: 'Enter an email address.' }],
}

const rows = shallowRef<Person[]>([])
const loading = ref(true)
const record = ref<Person>()
const draft = ref<Person>()
const open = ref(false)
const busy = ref(false)
const problem = ref('')
const done = ref('')
const section = ref<HTMLElement>()
const body = ref<HTMLElement>()
/** Where the row of the record was: the focus goes there when the row is gone. */
let place = 0

const dirty = computed(() => !!draft.value && JSON.stringify(draft.value) !== JSON.stringify(record.value))

function show(person: Person) {
  place = rows.value.findIndex((row) => row.id === person.id)
  record.value = person
  draft.value = undefined
  problem.value = done.value = ''
  open.value = true
}

/** The close button, Escape and the dark area. Typed changes are not dropped. */
function close() {
  if (busy.value) return
  if (dirty.value) return void (problem.value = 'Save or cancel your changes first.')
  open.value = false
}

async function edit() {
  draft.value = { ...record.value! }
  problem.value = ''
  await nextTick()
  body.value?.querySelector('input')?.focus()
}

async function view() {
  draft.value = undefined
  problem.value = ''
  await nextTick()
  body.value?.querySelector<HTMLElement>('[data-edit]')?.focus()
}

async function submit() {
  if (busy.value) return
  const person = { ...draft.value! }
  busy.value = true
  problem.value = ''
  try {
    await props.save(person)
  } catch {
    problem.value = 'Saving failed. Your changes are still here.'
    return
  } finally {
    busy.value = false
  }
  rows.value = rows.value.map((row) => (row.id === person.id ? person : row))
  record.value = person
  await view()
}

async function destroy() {
  const person = record.value!
  busy.value = true
  problem.value = ''
  try {
    await props.remove(person.id)
  } catch (error) {
    problem.value = `${person.name} was not deleted.`
    // Rejecting keeps the question open with OK usable again.
    throw error
  } finally {
    busy.value = false
  }
  rows.value = rows.value.filter((row) => row.id !== person.id)
  done.value = `${person.name} was deleted.`
  open.value = false
}

// The dialog gives the focus back by itself. Only a row that is gone needs another place.
function focusAfterClose() {
  if (rows.value.some((row) => row.id === record.value?.id)) return
  const buttons = section.value?.querySelectorAll<HTMLElement>('[data-open]') ?? []
  ;(buttons[Math.min(place, buttons.length - 1)] ?? section.value?.querySelector('h1'))?.focus()
}

onMounted(async () => {
  rows.value = await props.list()
  loading.value = false
})
</script>

<template>
  <section ref="section" class="flex flex-col gap-3">
    <h1 tabindex="-1" class="text-lg font-semibold">People</h1>
    <p role="status" class="text-sm text-ink-muted">{{ done }}</p>
    <ITable :columns="columns" :data-source="rows" row-key="id" :loading="loading" :pagination="false">
      <template #bodyCell="{ column, record: row }">
        <IButton v-if="column.key === 'open'" data-open :aria-label="`Open ${row.name}`" @click="show(row as Person)">Open</IButton>
      </template>
    </ITable>

    <IModal :model-value="open" :title="draft ? 'Edit person' : (record?.name ?? '')" :footer="null" destroy-on-close @cancel="close" @after-close="focusAfterClose">
      <div ref="body" class="flex flex-col gap-4">
        <IAlert v-if="problem" variant="danger" :message="problem" />
        <IForm v-if="draft" :model="draft" :rules="rules" layout="vertical" @finish="submit">
          <IFormItem label="Name" name="name"><IInput v-model="draft.name" /></IFormItem>
          <IFormItem label="Email" name="email"><IInput v-model="draft.email" type="email" /></IFormItem>
          <div class="flex justify-end gap-2">
            <IButton @click="view">Cancel</IButton>
            <IButton native-type="submit" variant="primary" :loading="busy">Save</IButton>
          </div>
        </IForm>
        <template v-else-if="record">
          <dl>
            <dt class="text-sm text-ink-muted">Email</dt>
            <dd class="wrap-break-word">{{ record.email }}</dd>
          </dl>
          <div class="flex flex-wrap justify-end gap-2">
            <IPopconfirm :title="`Delete ${record.name}?`" description="This cannot be undone." ok-text="Delete" :ok-button-props="{ danger: true }" @confirm="destroy">
              <IButton danger>Delete</IButton>
            </IPopconfirm>
            <IButton data-edit variant="primary" @click="edit">Edit</IButton>
          </div>
        </template>
      </div>
    </IModal>
  </section>
</template>
