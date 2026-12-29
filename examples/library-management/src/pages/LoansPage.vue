<!-- The return desk: find a loan by reader, card, title or ISBN, then return or renew it. -->
<script setup lang="ts">
import { IButton, IEmpty, IPagination, ISegmented } from '@ispa-tech/element-vue'
import { computed, useTemplateRef } from 'vue'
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
const { query, apply, keepInRange } = useListQuery({ q: '', view: 'open' })
const view = computed(() => (VIEWS.some((v) => v.value === query.value.view) ? query.value.view : 'open') as LoanView)
const { data, loading, failed, reload } = useLoader(() => JSON.stringify(query.value), () => api.loans({ ...query.value, view: view.value }))
keepInRange(data)

const region = useTemplateRef<HTMLElement>('region')
async function changed() {
  await reload({ quiet: true })
  // The button that asked may be gone with its row.
  region.value?.focus()
}
</script>

<template>
  <PageHeader title="Loans and returns" />

  <div role="search" class="mt-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
    <SearchInput class="xl:max-w-sm" :value="query.q" label="Search loans" placeholder="Reader, card, title or ISBN" @search="apply({ q: $event }, 'replace')" />
    <i-segmented class="self-start xl:self-auto" aria-label="Show loans" :model-value="view" :options="VIEWS" @update:model-value="apply({ view: String($event) })" />
  </div>
  <p class="mt-3 text-sm text-ink-muted" role="status" data-testid="count">{{ loading ? 'Loading loans' : data ? `${data.total} ${data.total === 1 ? 'loan' : 'loans'}` : '' }}</p>

  <section ref="region" aria-label="Loan list" tabindex="-1" class="mt-3">
    <LoadError v-if="failed" class="mb-3" message="The loans did not load." @retry="reload()" />
      <LoansTable
        v-if="!failed || data"
        :rows="data?.rows ?? []"
        :loading="loading"
        show-reader
        :returned-view="view === 'returned'"
        @changed="changed"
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
