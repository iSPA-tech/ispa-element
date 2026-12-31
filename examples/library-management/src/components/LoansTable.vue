<!--
  Loans as a table. On a phone only the first column stays; what the hidden columns said moves under its name, so nothing is
  lost and the page never scrolls sideways.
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
    { title: 'Reader', key: 'reader', responsive: props.of === 'book' ? undefined : ['md'] },
    { title: 'Borrowed', key: 'borrowed', responsive: ['xl'] },
    { title: 'Due', key: 'due', responsive: ['md'] },
    props.returnedView ? { title: 'Returned', key: 'returned', responsive: ['md'] } : { title: 'Actions', key: 'actions', align: 'right', responsive: ['md'] },
  ]
  return all.filter((column) => column.key !== props.of)
})
/** The column that stays on a phone. */
const lead = computed(() => (props.of === 'book' ? 'reader' : 'book'))
const loanOf = (record: unknown) => record as LoanRow
</script>

<template>
  <div ref="frame" tabindex="-1">
    <TablePanel>
      <i-table :columns="columns" :data-source="rows" row-key="id" size="small" :loading="loading && rows.length > 0" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'book' || column.key === 'reader'">
            <BookLink v-if="column.key === 'book'" :id="loanOf(record).bookId" :title="loanOf(record).title" :removed="loanOf(record).removed" />
            <ReaderLink v-else :loan="loanOf(record)" />
            <div v-if="column.key === lead" class="mt-1 space-y-1 text-sm text-ink-muted md:hidden">
              <ReaderLink v-if="!of" :loan="loanOf(record)" inline />
              <p>Borrowed {{ formatDay(loanOf(record).borrowed) }} · Due {{ formatDay(loanOf(record).due) }}</p>
              <p v-if="returnedView" class="flex flex-wrap items-center gap-x-2 gap-y-1">Returned {{ formatDay(loanOf(record).returned!) }} <LoanTag :loan="loanOf(record)" /></p>
              <div v-else class="flex flex-wrap items-center gap-2">
                <LoanTag :loan="loanOf(record)" />
                <LoanActions class="ml-auto" :loan="loanOf(record)" @changed="changed(loanOf(record), $event)" />
              </div>
            </div>
          </template>
          <span v-else-if="column.key === 'borrowed'" class="whitespace-nowrap">{{ formatDay(loanOf(record).borrowed) }}</span>
          <template v-else-if="column.key === 'due'">
            <span v-if="returnedView" class="whitespace-nowrap">{{ formatDay(loanOf(record).due) }}</span>
            <DueDate v-else :loan="loanOf(record)" />
            <p class="text-sm whitespace-nowrap text-ink-muted xl:hidden">Borrowed {{ formatDay(loanOf(record).borrowed) }}</p>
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
