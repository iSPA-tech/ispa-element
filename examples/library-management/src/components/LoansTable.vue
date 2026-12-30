<!--
  Loans as a table. On a phone only the first column and the actions stay; what the hidden columns said moves under
  the title, so nothing is lost and the page never scrolls sideways.
-->
<script setup lang="ts">
import { ITable, type TableColumn } from '@ispa-tech/element-vue'
import { computed, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { LoanRow } from '../data/api'
import { formatDay } from '../domain/dates'
import { keepFocus, rowButton } from '../keep-focus'
import DueDate from './DueDate.vue'
import LoanActions from './LoanActions.vue'
import TablePanel from './TablePanel.vue'

const props = defineProps<{
  rows: LoanRow[]
  loading?: boolean
  /** Leave out on the page of one reader. */
  showReader?: boolean
  returnedView?: boolean
  /** Takes the focus when the last loan has left the list. */
  whenEmpty?: () => HTMLElement | null | undefined
}>()
const emit = defineEmits<{ changed: [] }>()

// Returning a pile of books goes from row to row: the focus moves to the loan that took the place of the last one.
const frame = useTemplateRef<HTMLElement>('frame')
let last: { id: string; index: number; action: string } | undefined
function changed(loan: LoanRow, action: string) {
  last = { id: loan.id, index: props.rows.findIndex((row) => row.id === loan.id), action }
  emit('changed')
}
watch(
  () => props.rows,
  () => {
    const record = last
    last = undefined
    if (record) keepFocus(() => rowButton(frame.value, record, record.action) ?? props.whenEmpty?.() ?? frame.value)
  },
  { flush: 'post' },
)

const columns = computed(() => {
  const all: TableColumn[] = [
    { title: 'Book', key: 'book' },
    { title: 'Reader', key: 'reader', responsive: ['md'] },
    { title: 'Borrowed', key: 'borrowed', responsive: ['xl'] },
    { title: 'Due', key: 'due', responsive: ['md'] },
    props.returnedView ? { title: 'Returned', key: 'returned', responsive: ['md'] } : { title: 'Actions', key: 'actions', align: 'right', responsive: ['md'] },
  ]
  return all.filter((column) => props.showReader || column.key !== 'reader')
})
const loanOf = (record: unknown) => record as LoanRow
</script>

<template>
  <div ref="frame" tabindex="-1">
  <TablePanel>
  <i-table
    :columns="columns"
    :data-source="rows"
    row-key="id"
    size="small"
    :loading="loading"
    :pagination="false"
  >
    <template #bodyCell="{ column, record }">
      <template v-if="column.key === 'book'">
        <p class="font-medium wrap-anywhere">{{ loanOf(record).title }}</p>
        <div class="mt-1 space-y-1 text-sm text-ink-muted md:hidden">
          <p v-if="showReader">{{ loanOf(record).reader }} · {{ loanOf(record).card }}</p>
          <p v-if="returnedView">Due {{ formatDay(loanOf(record).due) }}, returned {{ formatDay(loanOf(record).returned!) }}</p>
          <div v-else class="flex flex-wrap items-center justify-between gap-2">
            <DueDate :loan="loanOf(record)" labelled />
            <LoanActions class="ml-auto" :loan="loanOf(record)" @changed="changed(loanOf(record), $event)" />
          </div>
        </div>
      </template>
      <template v-else-if="column.key === 'reader'">
        <RouterLink :to="`/readers/${loanOf(record).readerId}`" class="text-primary-ink hover:underline">{{ loanOf(record).reader }}</RouterLink>
        <p class="text-sm text-ink-muted">{{ loanOf(record).card }}</p>
      </template>
      <span v-else-if="column.key === 'borrowed'" class="whitespace-nowrap">{{ formatDay(loanOf(record).borrowed) }}</span>
      <template v-else-if="column.key === 'due'">
        <span v-if="returnedView" class="whitespace-nowrap">{{ formatDay(loanOf(record).due) }}</span>
        <DueDate v-else :loan="loanOf(record)" />
      </template>
      <span v-else-if="column.key === 'returned'" class="whitespace-nowrap">{{ formatDay(loanOf(record).returned!) }}</span>
      <LoanActions v-else-if="column.key === 'actions'" :loan="loanOf(record)" @changed="changed(loanOf(record), $event)" />
    </template>
    <template #emptyText>
      <div v-if="loading" class="py-8">Loading</div>
      <slot v-else name="empty" />
    </template>
  </i-table>
  </TablePanel>
  </div>
</template>
