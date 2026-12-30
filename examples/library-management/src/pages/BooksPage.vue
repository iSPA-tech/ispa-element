<script setup lang="ts">
import { IButton, IEmpty, IPagination, ISelect, ITable, Modal, message, type TableColumn } from '@ispa-tech/element-vue'
import { ref, useTemplateRef } from 'vue'
import { api } from '../api'
import BookActions from '../components/BookActions.vue'
import BookCopies from '../components/BookCopies.vue'
import BookDialog from '../components/BookDialog.vue'
import LoadError from '../components/LoadError.vue'
import PageHeader from '../components/PageHeader.vue'
import SearchInput from '../components/SearchInput.vue'
import TablePanel from '../components/TablePanel.vue'
import { PAGE_SIZE, type BookRow } from '../data/api'
import { CATEGORIES } from '../domain/types'
import { PlusIcon } from '../icons'
import { useListQuery } from '../use-list-query'
import { keepFocus, rowButton } from '../keep-focus'
import { useLoader } from '../use-loader'
import { useQuestion } from '../use-question'

const { query, apply, keepInRange } = useListQuery({ q: '', category: '', availability: '' }, { category: CATEGORIES, availability: ['available', 'none'] })
const { data, loading, failed, reload } = useLoader(() => JSON.stringify(query.value), () => api.books(query.value))
keepInRange(data)

const categories = [{ value: '', label: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]
const availability = [
  { value: '', label: 'Any availability' },
  { value: 'available', label: 'On the shelf' },
  { value: 'none', label: 'All copies out' },
]

/** `undefined` is closed, `null` a new book. */
const editing = ref<string | null>()
const region = useTemplateRef<HTMLElement>('region')
const indexOf = (id: string) => data.value?.rows.findIndex((row) => row.id === id) ?? 0
async function saved(book: BookRow) {
  const added = editing.value === null
  const record = { id: book.id, index: indexOf(book.id) }
  editing.value = undefined
  if (added) message.success({ content: `Added “${book.title}”`, action: { label: 'Show', onClick: () => apply({ q: book.isbn, category: '', availability: '' }) } })
  else message.success('Book saved')
  // Quiet, so the row that has the focus stays in place.
  await reload({ quiet: true })
  // The edited book may have moved, or no longer match the search.
  keepFocus(() => rowButton(region.value, record, 'Edit') ?? region.value)
}

const ask = useQuestion()
function remove(book: BookRow) {
  if (book.onLoan) {
    ask(
      {
        title: 'This book cannot be deleted',
        content: `${book.onLoan} ${book.onLoan === 1 ? 'copy is' : 'copies are'} on loan. Take ${book.onLoan === 1 ? 'it' : 'them'} back first.`,
        okText: 'Close',
      },
      Modal.warning,
    )
    return
  }
  let deleted: { id: string; index: number } | undefined
  ask({
    title: `Delete “${book.title}”?`,
    content: 'This cannot be undone. The loan history keeps the entry as a removed book.',
    okText: 'Delete',
    okType: 'danger',
    onOk: async () => {
      const place = { id: book.id, index: indexOf(book.id) }
      try {
        await api.removeBook(book.id)
      } catch (error) {
        message.error((error as Error).message)
        throw error // the question stays open
      }
      message.success('Book deleted')
      deleted = place
    },
    // The question has closed and has given the focus back to the button, which now leaves with its row.
    afterClose: async () => {
      const place = deleted
      if (!place) return
      await reload({ quiet: true })
      keepFocus(() => rowButton(region.value, place, 'Delete') ?? region.value)
    },
  })
}

const columns: TableColumn[] = [
  { title: 'Book', key: 'book' },
  { title: 'Category', dataIndex: 'category', key: 'category', responsive: ['xl'] },
  { title: 'ISBN', dataIndex: 'isbn', key: 'isbn', responsive: ['xl'] },
  { title: 'On the shelf', key: 'copies', responsive: ['md'] },
  { title: 'Actions', key: 'actions', align: 'right', responsive: ['md'] },
]
const bookOf = (record: unknown) => record as BookRow
</script>

<template>
  <PageHeader title="Books">
    <i-button variant="primary" :icon="PlusIcon" @click="editing = null">Add book</i-button>
  </PageHeader>

  <div role="search" class="mt-6 grid grid-cols-2 gap-3 md:grid-cols-[1fr_12rem_12rem]">
    <SearchInput class="col-span-2 md:col-span-1" :value="query.q" label="Search books" placeholder="Title, author or ISBN" @search="apply({ q: $event }, 'replace')" />
    <i-select aria-label="Category" :model-value="query.category" :options="categories" @update:model-value="apply({ category: String($event) })" />
    <i-select aria-label="Availability" :model-value="query.availability" :options="availability" @update:model-value="apply({ availability: String($event) })" />
  </div>
  <p class="mt-3 text-sm text-ink-muted" role="status" data-testid="count">{{ loading ? 'Loading books' : data ? `${data.total} ${data.total === 1 ? 'book' : 'books'}` : '' }}</p>

  <section ref="region" aria-label="Book list" tabindex="-1" class="mt-3">
    <LoadError v-if="failed" class="mb-3" message="The books did not load." @retry="reload()" />
    <TablePanel v-if="!failed || data">
      <i-table
        :columns="columns"
        :data-source="data?.rows ?? []"
        row-key="id"
        size="small"
        :loading="loading"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'book'">
            <p class="font-medium wrap-anywhere">{{ bookOf(record).title }}</p>
            <p class="text-sm text-ink-muted">{{ bookOf(record).author }} · {{ bookOf(record).year }}</p>
            <div class="mt-1 flex flex-wrap items-center justify-between gap-2 md:hidden">
              <BookCopies :book="bookOf(record)" labelled />
              <BookActions class="ml-auto" :book="bookOf(record)" @edit="editing = bookOf(record).id" @remove="remove(bookOf(record))" />
            </div>
          </template>
          <span v-else-if="column.key === 'isbn'" class="whitespace-nowrap tabular-nums">{{ bookOf(record).isbn }}</span>
          <BookCopies v-else-if="column.key === 'copies'" :book="bookOf(record)" />
          <BookActions v-else-if="column.key === 'actions'" class="justify-end" :book="bookOf(record)" @edit="editing = bookOf(record).id" @remove="remove(bookOf(record))" />
        </template>
        <template #emptyText>
          <div v-if="loading" class="py-8">Loading</div>
          <i-empty v-else-if="data?.all" title="No matching books" description="Change the search or the filters.">
            <template #action><i-button @click="apply({ q: '', category: '', availability: '' })">Clear filters</i-button></template>
          </i-empty>
          <i-empty v-else title="No books yet" description="Add the first one with Add book." />
        </template>
      </i-table>
    </TablePanel>
    <div v-if="data && data.total > PAGE_SIZE" class="mt-4 flex justify-end">
      <i-pagination :model-value="query.page" :page-size="PAGE_SIZE" :total="data.total" :show-size-changer="false" @change="apply({ page: $event })" />
    </div>
  </section>

  <BookDialog v-if="editing !== undefined" :book-id="editing" @saved="saved" @close="editing = undefined" />
</template>
