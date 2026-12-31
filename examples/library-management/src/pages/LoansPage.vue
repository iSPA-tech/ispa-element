<!-- The return desk: find a loan by reader, card, title or ISBN, then return or renew it. -->
<script setup lang="ts">
import { IButton, IEmpty, IPagination, ISegmented } from '@ispa-tech/element-vue'
import { computed, onMounted, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '../api'
import LoadError from '../components/LoadError.vue'
import LoansTable from '../components/LoansTable.vue'
import PageHeader from '../components/PageHeader.vue'
import SearchInput from '../components/SearchInput.vue'
import { PAGE_SIZE, type LoanView } from '../data/api'
import { useListQuery } from '../use-list-query'
import { useLoader } from '../use-loader'

const VIEWS = [
  { value: 'open', label: 'On loan' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'due-today', label: 'Due today' },
  { value: 'returned', label: 'Returned' },
]
const { query, apply, keepInRange } = useListQuery({ q: '', view: 'open' }, { view: VIEWS.map((v) => v.value) })
const view = computed(() => query.value.view as LoanView)
const { data, loading, failed, reload } = useLoader(() => JSON.stringify(query.value), () => api.loans({ ...query.value, view: view.value }))
keepInRange(data)

// The return desk starts in the search, and comes back to it when the loan that was searched for is dealt with, so
// the next card or ISBN can be scanned at once. A link to a view leads to its list instead.
const search = useTemplateRef('search')
const route = useRoute()
onMounted(() => {
  if (!Object.keys(route.query).length) search.value?.focus()
})
const nextSearch = () => {
  if (query.value.q) search.value?.focus()
  return query.value.q ? (document.activeElement as HTMLElement) : undefined
}
</script>

<template>
  <PageHeader title="Loans and returns" />

  <div role="search" class="mt-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
    <SearchInput ref="search" class="xl:max-w-sm" :value="query.q" label="Search loans" placeholder="Reader, card, title or ISBN" @search="apply({ q: $event }, 'replace')" />
    <i-segmented class="self-start xl:self-auto" aria-label="Show loans" :model-value="view" :options="VIEWS" @update:model-value="apply({ view: String($event) })" />
  </div>
  <p class="mt-3 text-sm text-ink-muted" role="status" data-testid="count">{{ loading ? 'Loading loans' : data ? `${data.total} ${data.total === 1 ? 'loan' : 'loans'}` : '' }}</p>

  <section aria-label="Loan list" class="mt-3">
    <LoadError v-if="failed" class="mb-3" message="The loans did not load." @retry="reload()" />
    <!-- The last answer stays in sight while the next one loads, under the headings of its own view. When that one fails, rows of another view would mislead. -->
    <LoansTable
      v-if="!failed || data?.view === view"
      :rows="data?.rows ?? []"
      :loading="loading"
      :returned-view="data?.view === 'returned'"
      :when-empty="nextSearch"
      @changed="reload({ quiet: true })"
    >
      <template #empty>
        <i-empty v-if="query.q" title="No matching loans" :description="`Nothing in this view matches “${query.q}”.`">
          <template #action><i-button @click="apply({ q: '' })">Clear search</i-button></template>
        </i-empty>
        <i-empty v-else-if="view === 'overdue'" title="Nothing is overdue" description="Every open loan is within its due date." />
        <i-empty v-else-if="view === 'due-today'" title="Nothing is due today" />
        <i-empty v-else-if="view === 'returned'" title="No returns yet" />
        <i-empty v-else title="No open loans" description="Lend a book and it appears here." />
      </template>
    </LoansTable>
    <div v-if="data && data.total > PAGE_SIZE" class="mt-4 flex justify-end">
      <i-pagination :model-value="query.page" :page-size="PAGE_SIZE" :total="data.total" :show-size-changer="false" @change="apply({ page: $event })" />
    </div>
  </section>
</template>
