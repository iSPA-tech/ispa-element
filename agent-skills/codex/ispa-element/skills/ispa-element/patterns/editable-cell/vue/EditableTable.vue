<script setup lang="ts">
// A table whose names are edited in place. One save for a record at a time, and no older answer replaces a newer edit.
import { IAlert, IButton, IEditableText, ITable } from '@ispa-tech/element-vue'
import { onMounted, ref, shallowRef } from 'vue'

type Person = { id: number; name: string; email: string }

const props = defineProps<{
  list: () => Promise<Person[]>
  save: (id: number, name: string) => Promise<unknown>
}>()

const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name' },
  { title: 'Email', dataIndex: 'email', key: 'email', ellipsis: true },
]
const rows = shallowRef<Person[]>([])
const loading = ref(true)
const failed = ref(false)
/** Outside the cells: a reload draws new cells while a save may still be running. */
const pending = new Set<number>()
/** What was saved, and when, counted against the start of each load. */
const saved = new Map<number, { name: string; at: number }>()
let clock = 0
let request = 0

async function reload() {
  const mine = ++request
  const started = ++clock
  loading.value = true
  failed.value = false
  try {
    const answer = await props.list()
    if (mine !== request) return
    // This answer may have left the server before a save that has finished since.
    rows.value = answer.map((row) => {
      const newer = saved.get(row.id)
      return newer && newer.at > started ? { ...row, name: newer.name } : row
    })
  } catch {
    if (mine === request) failed.value = true
  }
  if (mine === request) loading.value = false
}

async function commit(id: number, name: string, done: (error?: string) => void) {
  if (pending.has(id)) return done('The last change is still being saved. Press Enter again in a moment.')
  pending.add(id)
  try {
    await props.save(id, name)
    saved.set(id, { name, at: ++clock })
    rows.value = rows.value.map((row) => (row.id === id ? { ...row, name } : row))
    done()
  } catch {
    done('Saving failed. Press Enter to try again or Escape to undo.')
  } finally {
    pending.delete(id)
  }
}

onMounted(reload)
</script>

<template>
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between gap-2">
      <h1 class="text-lg font-semibold">People</h1>
      <IButton :loading="loading" @click="reload">Reload</IButton>
    </div>
    <IAlert v-if="failed" variant="danger" message="The list did not load." />
    <p v-if="loading" role="status" class="text-sm text-ink-muted">Loading</p>
    <ITable v-else :columns="columns" :data-source="rows" row-key="id" :pagination="false">
      <template #bodyCell="{ column, record, text }">
        <IEditableText
          v-if="column.key === 'name'"
          :model-value="record.name"
          :label="`name of ${record.name}`"
          :maxlength="80"
          class="min-w-48"
          @save="(name: string, done: (error?: string) => void) => commit(record.id, name, done)"
        />
        <template v-else>{{ text }}</template>
      </template>
    </ITable>
  </section>
</template>
