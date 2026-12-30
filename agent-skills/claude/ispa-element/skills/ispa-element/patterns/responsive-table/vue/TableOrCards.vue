<script setup lang="ts">
// The same records as a table on a wide screen and as a list of cards on a phone.
import { IButton, ITable, ITag, type TableColumn } from '@ispa-tech/element-vue'

type Person = { id: number; name: string; email: string; status: string; joined: string }

defineProps<{ rows: Person[]; edit: (person: Person) => void }>()

/** What stands beside the name, in the table and on the card. A field that is added here is in both. */
const fields = [
  { title: 'Email', dataIndex: 'email' },
  { title: 'Joined', dataIndex: 'joined' },
] as const
const columns: TableColumn[] = [{ title: 'Name', dataIndex: 'name' }, ...fields, { title: 'Status', key: 'status' }, { title: 'Edit', key: 'edit', align: 'right' }]
</script>

<template>
  <section aria-label="People">
    <!-- Both are in the page and `display: none` hides one from everybody, so nothing is read twice and no script has to know the width. -->
    <ITable class="max-md:hidden" :columns="columns" :data-source="rows" row-key="id" size="middle" :pagination="false">
      <template #bodyCell="{ column, record }">
        <ITag v-if="column.key === 'status'">{{ record.status }}</ITag>
        <IButton v-else-if="column.key === 'edit'" :aria-label="`Edit ${record.name}`" @click="edit(record as Person)">Edit</IButton>
      </template>
    </ITable>
    <p v-if="!rows.length" class="py-8 text-center text-ink-muted md:hidden">No people yet.</p>
    <ul v-else role="list" class="flex flex-col gap-3 md:hidden">
      <li v-for="person in rows" :key="person.id" class="rounded-lg border border-border bg-surface p-4">
        <div class="flex items-start justify-between gap-2">
          <p class="min-w-0 font-semibold wrap-anywhere">{{ person.name }}</p>
          <ITag>{{ person.status }}</ITag>
        </div>
        <dl class="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
          <template v-for="field in fields" :key="field.dataIndex">
            <dt class="text-ink-muted">{{ field.title }}</dt>
            <dd class="wrap-anywhere">{{ person[field.dataIndex] }}</dd>
          </template>
        </dl>
        <IButton block class="mt-3" size="lg" :aria-label="`Edit ${person.name}`" @click="edit(person)">Edit</IButton>
      </li>
    </ul>
  </section>
</template>
