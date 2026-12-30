<script setup lang="ts">
import { IButton, IEmpty, IPagination, ISelect, ITable, ITag } from '@ispa-tech/element-vue'
import { RouterLink, useRouter } from 'vue-router'
import { api } from '../api'
import LoadError from '../components/LoadError.vue'
import PageHeader from '../components/PageHeader.vue'
import SearchInput from '../components/SearchInput.vue'
import TablePanel from '../components/TablePanel.vue'
import { PAGE_SIZE, type ReaderRow } from '../data/api'
import { LOAN_LIMIT } from '../domain/rules'
import { useListQuery } from '../use-list-query'
import { useLoader } from '../use-loader'

const router = useRouter()
const { query, apply, keepInRange } = useListQuery({ q: '', status: '' })
const { data, loading, failed, reload } = useLoader(() => JSON.stringify(query.value), () => api.readers(query.value))
keepInRange(data)

const statuses = [
  { value: '', label: 'All accounts' },
  { value: 'active', label: 'Active' },
  { value: 'blocked', label: 'Blocked' },
]
const columns = [
  { title: 'Reader', key: 'reader' },
  { title: 'Email', dataIndex: 'email', key: 'email', responsive: ['xl' as const] },
  { title: 'On loan', key: 'open', responsive: ['md' as const] },
  { title: 'Account', key: 'status', responsive: ['md' as const] },
  { title: 'Actions', key: 'actions', align: 'right' as const },
]
const readerOf = (record: unknown) => record as ReaderRow
</script>

<template>
  <PageHeader title="Readers" />

  <div role="search" class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_12rem]">
    <SearchInput :value="query.q" label="Search readers" placeholder="Name, card or email" @search="apply({ q: $event }, 'replace')" />
    <i-select aria-label="Account status" :model-value="query.status" :options="statuses" @update:model-value="apply({ status: String($event) })" />
  </div>
  <p class="mt-3 text-sm text-ink-muted" role="status" data-testid="count">{{ loading ? 'Loading readers' : data ? `${data.total} ${data.total === 1 ? 'reader' : 'readers'}` : '' }}</p>

  <section aria-label="Reader list" class="mt-3">
    <LoadError v-if="failed" class="mb-3" message="The readers did not load." @retry="reload()" />
    <TablePanel v-if="!failed || data">
      <i-table
        :columns="columns"
        :data-source="((data?.rows ?? []) as unknown as Record<string, unknown>[])"
        row-key="id"
        size="middle"
        :loading="loading"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'reader'">
            <RouterLink :to="`/readers/${readerOf(record).id}`" class="font-medium text-ink underline underline-offset-2 wrap-anywhere">{{ readerOf(record).name }}</RouterLink>
            <p class="text-sm text-ink-muted">{{ readerOf(record).card }}</p>
            <div class="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted md:hidden">
              <span>{{ readerOf(record).open }} of {{ LOAN_LIMIT }} on loan</span>
              <i-tag v-if="readerOf(record).overdue" color="error">{{ readerOf(record).overdue }} overdue</i-tag>
              <i-tag v-if="readerOf(record).status === 'blocked'" color="error">Blocked</i-tag>
            </div>
          </template>
          <span v-else-if="column.key === 'open'" class="inline-flex flex-wrap items-center gap-2 tabular-nums">
            <span class="whitespace-nowrap">{{ readerOf(record).open }} of {{ LOAN_LIMIT }}</span>
            <i-tag v-if="readerOf(record).overdue" color="error">{{ readerOf(record).overdue }} overdue</i-tag>
          </span>
          <i-tag v-else-if="column.key === 'status'" :color="readerOf(record).status === 'blocked' ? 'error' : 'success'">{{ readerOf(record).status === 'blocked' ? 'Blocked' : 'Active' }}</i-tag>
          <i-button v-else-if="column.key === 'actions'" size="sm" :disabled="readerOf(record).status === 'blocked' || readerOf(record).open >= LOAN_LIMIT" :aria-label="`Lend to ${readerOf(record).name}`" @click="router.push({ path: '/lend', query: { reader: readerOf(record).id } })">Lend</i-button>
        </template>
        <template #emptyText>
          <div v-if="loading" class="py-8">Loading</div>
          <i-empty v-else-if="data?.all" title="No matching readers" description="Change the search or the filter.">
            <template #action><i-button @click="apply({ q: '', status: '' })">Clear filters</i-button></template>
          </i-empty>
          <i-empty v-else title="No readers yet" />
        </template>
      </i-table>
    </TablePanel>
    <div v-if="data && data.total > PAGE_SIZE" class="mt-4 flex justify-end">
      <i-pagination :model-value="query.page" :page-size="PAGE_SIZE" :total="data.total" :show-size-changer="false" @change="apply({ page: $event })" />
    </div>
  </section>
</template>
