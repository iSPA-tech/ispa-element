<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { IButton, IEmpty, IPagination, ISelect, ISkeleton, ITable, ITag, type TableColumn } from '@ispa-tech/element-vue'
import { RouterLink, useRouter } from 'vue-router'
import { api } from '../api'
import LoadError from '../components/LoadError.vue'
import PageHeader from '../components/PageHeader.vue'
import ReaderActions from '../components/ReaderActions.vue'
import ReaderDialog from '../components/ReaderDialog.vue'
import SearchInput from '../components/SearchInput.vue'
import TablePanel from '../components/TablePanel.vue'
import { PAGE_SIZE, type ReaderRow } from '../data/api'
import { LOAN_LIMIT } from '../domain/rules'
import { PlusIcon } from '../icons'
import { keepFocus, rowButton } from '../keep-focus'
import { done } from '../notify'
import { useListQuery } from '../use-list-query'
import { useLoader } from '../use-loader'

const router = useRouter()
const { query, apply, keepInRange } = useListQuery({ q: '', status: '' }, { status: ['active', 'blocked'] })
const { data, loading, failed, reload } = useLoader(() => JSON.stringify(query.value), () => api.readers(query.value))
keepInRange(data)

/** `undefined` is closed, `null` a new reader. */
const editing = ref<string | null>()
const region = useTemplateRef<HTMLElement>('region')
async function saved(reader: ReaderRow) {
  const added = editing.value === null
  const record = { id: reader.id, index: data.value?.rows.findIndex((row) => row.id === reader.id) ?? 0 }
  editing.value = undefined
  if (added) done(`Added ${reader.name}, card ${reader.card}`, { label: 'Open', onClick: () => void router.push(`/readers/${reader.id}`) })
  else done('Reader saved')
  await reload({ quiet: true })
  // The edited reader may have moved, or no longer match the search.
  keepFocus(() => rowButton(region.value, record, 'Edit') ?? region.value)
}

const statuses = [
  { value: '', label: 'All accounts' },
  { value: 'active', label: 'Active' },
  { value: 'blocked', label: 'Blocked' },
]
const columns: TableColumn[] = [
  { title: 'Reader', key: 'reader' },
  { title: 'Email', dataIndex: 'email', key: 'email', responsive: ['xl'] },
  { title: 'On loan', key: 'open', responsive: ['md'] },
  { title: 'Account', key: 'status', responsive: ['md'] },
  { title: 'Actions', key: 'actions', align: 'right', responsive: ['md'] },
]
const readerOf = (record: unknown) => record as ReaderRow
</script>

<template>
  <PageHeader title="Readers">
    <i-button variant="primary" :icon="PlusIcon" @click="editing = null">Add reader</i-button>
  </PageHeader>

  <div role="search" class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_12rem]">
    <SearchInput :value="query.q" label="Search readers" placeholder="Name, card or email" @search="apply({ q: $event }, 'replace')" />
    <i-select aria-label="Account status" :model-value="query.status" :options="statuses" @update:model-value="apply({ status: String($event) })" />
  </div>
  <p class="mt-3 text-sm text-ink-muted" role="status" data-testid="count">{{ loading ? 'Loading readers' : data ? `${data.total} ${data.total === 1 ? 'reader' : 'readers'}` : '' }}</p>

  <section ref="region" aria-label="Reader list" tabindex="-1" class="mt-3">
    <LoadError v-if="failed" class="mb-3" message="The readers did not load." @retry="reload()" />
    <TablePanel v-if="!failed || data">
      <i-table
        :columns="columns"
        :data-source="data?.rows ?? []"
        row-key="id"
        size="small"
        :loading="loading && Boolean(data?.rows.length)"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'reader'">
            <RouterLink :to="`/readers/${readerOf(record).id}`" class="font-medium text-primary-ink hover:underline wrap-anywhere">{{ readerOf(record).name }}</RouterLink>
            <p class="text-sm text-ink-muted wrap-anywhere">{{ readerOf(record).card }}<span class="xl:hidden"> · {{ readerOf(record).email }}</span></p>
            <div class="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted md:hidden">
              <span>{{ readerOf(record).open }} of {{ LOAN_LIMIT }} on loan</span>
              <i-tag v-if="readerOf(record).overdue" color="error">{{ readerOf(record).overdue }} overdue</i-tag>
              <i-tag v-if="readerOf(record).status === 'blocked'" color="error">Blocked</i-tag>
              <i-tag v-if="readerOf(record).open >= LOAN_LIMIT" color="warning">Limit reached</i-tag>
              <ReaderActions class="ml-auto" :reader="readerOf(record)" @edit="editing = readerOf(record).id" />
            </div>
          </template>
          <span v-else-if="column.key === 'open'" class="inline-flex flex-wrap items-center gap-2 tabular-nums">
            <span class="whitespace-nowrap">{{ readerOf(record).open }} of {{ LOAN_LIMIT }}</span>
            <i-tag v-if="readerOf(record).overdue" color="error">{{ readerOf(record).overdue }} overdue</i-tag>
            <i-tag v-if="readerOf(record).open >= LOAN_LIMIT" color="warning">Limit reached</i-tag>
          </span>
          <template v-else-if="column.key === 'status'">
            <i-tag v-if="readerOf(record).status === 'blocked'" color="error">Blocked</i-tag>
            <template v-else>Active</template>
          </template>
          <ReaderActions v-else-if="column.key === 'actions'" class="justify-end" :reader="readerOf(record)" @edit="editing = readerOf(record).id" />
        </template>
        <template #emptyText>
          <i-skeleton v-if="loading" class="py-3" :rows="10" />
          <i-empty v-else-if="data?.all" title="No matching readers" description="Change the search or the filter.">
            <template #action><i-button @click="apply({ q: '', status: '' })">Clear filters</i-button></template>
          </i-empty>
          <i-empty v-else title="No readers yet" description="Add the first one with Add reader." />
        </template>
      </i-table>
    </TablePanel>
    <div v-if="data && data.total > PAGE_SIZE" class="mt-4 flex justify-end">
      <i-pagination :model-value="query.page" :page-size="PAGE_SIZE" :total="data.total" :show-size-changer="false" @change="apply({ page: $event })" />
    </div>
  </section>

  <ReaderDialog v-if="editing !== undefined" :reader-id="editing" @saved="saved" @close="editing = undefined" />
</template>
