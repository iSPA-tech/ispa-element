<!--
  Loans as a table, and in a narrow box as records.
-->
<script setup lang="ts">
import { ISkeleton, ITable, type TableColumn } from '@ispa-tech/element-vue'
import { computed, useTemplateRef, watch } from 'vue'
import type { LoanRow } from '../data/api'
import { formatDay } from '../domain/dates'
import { keepFocus, rowButton } from '../keep-focus'
import BookLink from './BookLink.vue'
import DueDate from './DueDate.vue'
import LoanActions from './LoanActions.vue'
import LoanTag from './LoanTag.vue'
import ReaderLink from './ReaderLink.vue'
import TablePanel from './TablePanel.vue'

const props = defineProps<{
  rows: LoanRow[]
  loading?: boolean
  /** The page of one reader or of one book: the column that would say the same in every row is left out. */
  of?: 'reader' | 'book'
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
    { title: 'Reader', key: 'reader' },
    { title: 'Borrowed', key: 'borrowed', fold: 'lg' },
    { title: 'Due', key: 'due' },
    props.returnedView ? { title: 'Returned', key: 'returned' } : { title: 'Actions', key: 'actions', align: 'right', label: false },
  ]
  return all.filter((column) => column.key !== props.of)
})
const loanOf = (record: unknown) => record as LoanRow
</script>

<template>
  <div ref="frame" tabindex="-1">
    <TablePanel>
      <i-table :columns="columns" :data-source="rows" row-key="id" size="small" :loading="loading && rows.length > 0" :pagination="false" stack caption="Loans">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'book' || column.key === 'reader'">
            <BookLink v-if="column.key === 'book'" :id="loanOf(record).bookId" :title="loanOf(record).title" :removed="loanOf(record).removed" />
            <ReaderLink v-else :loan="loanOf(record)" />
          </template>
          <span v-else-if="column.key === 'borrowed'" class="whitespace-nowrap">{{ formatDay(loanOf(record).borrowed) }}</span>
          <template v-else-if="column.key === 'due'">
            <span v-if="returnedView" class="whitespace-nowrap">{{ formatDay(loanOf(record).due) }}</span>
            <DueDate v-else :loan="loanOf(record)" />
          </template>
          <span v-else-if="column.key === 'returned'" class="inline-flex flex-wrap items-center gap-x-2 gap-y-1 xl:flex-nowrap">
            <span class="whitespace-nowrap">{{ formatDay(loanOf(record).returned!) }}</span>
            <LoanTag :loan="loanOf(record)" />
          </span>
          <LoanActions v-else-if="column.key === 'actions'" :loan="loanOf(record)" @changed="changed(loanOf(record), $event)" />
        </template>
        <template #emptyText>
          <i-skeleton v-if="loading" class="py-3" :rows="10" />
          <slot v-else name="empty" />
        </template>
      </i-table>
    </TablePanel>
  </div>
</template>
