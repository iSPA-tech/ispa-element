<script setup lang="ts">
// Select rows and act on all of them. The selection survives a failure and is cleared after success.
import { IAlert, IButton, IPopconfirm, ITable } from '@ispa-tech/element-vue'
import { onMounted, ref, shallowRef } from 'vue'

type Person = { id: number; name: string; status: string }

const props = defineProps<{ list: () => Promise<Person[]>; archive: (ids: number[]) => Promise<unknown> }>()

const columns = [
  { title: 'Name', dataIndex: 'name' },
  { title: 'Status', dataIndex: 'status' },
]
const rows = shallowRef<Person[]>([])
const selected = ref<number[]>([])
const loading = ref(true)
const busy = ref(false)
const failed = ref(false)
const done = ref('')
const onSelect = (keys: (string | number)[]) => (selected.value = keys as number[])

async function archive() {
  if (busy.value) return
  busy.value = true
  failed.value = false
  done.value = ''
  const ids = [...selected.value]
  try {
    await props.archive(ids)
  } catch (error) {
    failed.value = true
    throw error
  } finally {
    busy.value = false
  }
  rows.value = rows.value.filter((row) => !ids.includes(row.id))
  selected.value = []
  done.value = `${ids.length} archived.`
}

onMounted(async () => {
  rows.value = await props.list()
  loading.value = false
})
</script>

<template>
  <section class="flex flex-col gap-3">
    <div class="flex flex-wrap items-center gap-2">
      <p role="status" class="grow text-sm text-ink-muted">{{ selected.length ? `${selected.length} selected` : done || 'Nothing selected' }}</p>
      <IButton v-if="selected.length" @click="selected = []">Clear selection</IButton>
      <IPopconfirm :title="`Archive ${selected.length} people?`" ok-text="Archive" :disabled="!selected.length" @confirm="archive()">
        <IButton variant="primary" :disabled="!selected.length" :loading="busy">Archive</IButton>
      </IPopconfirm>
    </div>
    <IAlert v-if="failed" variant="danger" message="Archiving failed. The selection is unchanged." />
    <ITable
      :columns="columns"
      :data-source="rows"
      row-key="id"
      :loading="loading"
      :pagination="false"
      :row-selection="{ selectedRowKeys: selected, onChange: onSelect }"
      :row-label="(row: Record<string, unknown>) => String(row.name)"
    />
  </section>
</template>
