<!-- A small list and a dialog that edits one record, as an admin page writes them. The slot holds the form items. -->
<script setup lang="ts" generic="T extends { id: number }, D extends object = T">
import { IAlert, IButton, IForm, IModal, ITable } from '@ispa-tech/element-vue'
import { onMounted, ref, shallowRef, type Ref } from 'vue'

const props = defineProps<{
  title: string
  columns: Array<{ title: string; dataIndex: string }>
  store: { list(): Promise<T[]>; get(id: number): Promise<T>; save(record: T): Promise<T> }
  rules?: Record<string, object[]>
  /** What the form edits, and back. Without them the form edits the record itself. */
  toDraft?: (record: T) => D
  toRecord?: (draft: D) => T
}>()
defineSlots<{ default(slot: { draft: D }): unknown }>()

const rows = shallowRef<T[]>([])
const draft = ref() as Ref<D | undefined>
const open = ref(false)
const saving = ref(false)
const error = ref('')

const load = async () => (rows.value = await props.store.list())
onMounted(load)

async function edit(row: T) {
  const record = await props.store.get(row.id)
  draft.value = props.toDraft ? props.toDraft(record) : (record as unknown as D)
  error.value = ''
  open.value = true
}

// On purpose there is no `if (saving.value) return` here: that a form is sent once while its button is loading is the library's promise.
async function save() {
  saving.value = true
  error.value = ''
  try {
    await props.store.save(props.toRecord ? props.toRecord(draft.value!) : (draft.value as unknown as T))
    open.value = false
    await load()
  } catch (failure) {
    error.value = (failure as Error).message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <main class="mx-auto max-w-3xl p-6">
    <h1 class="mb-4 text-lg font-semibold">{{ title }}</h1>
    <i-table :columns="[...columns, { title: 'Actions', key: 'actions' }]" :data-source="rows" row-key="id" :pagination="false" size="small">
      <template #bodyCell="{ column, record }">
        <i-button v-if="column.key === 'actions'" size="sm" @click="edit(record as T)">Edit {{ record.id }}</i-button>
      </template>
    </i-table>
    <i-modal v-model="open" :title="`Edit ${title}`" :footer="null" destroy-on-close>
      <i-form v-if="draft" :model="(draft as Record<string, unknown>)" :rules="rules" layout="vertical" @finish="save">
        <i-alert v-if="error" variant="danger" :message="error" class="mb-4" />
        <slot :draft="draft" />
        <div class="flex justify-end gap-2">
          <i-button :disabled="saving" @click="open = false">Cancel</i-button>
          <i-button native-type="submit" variant="primary" :loading="saving">Save</i-button>
        </div>
      </i-form>
    </i-modal>
  </main>
</template>
