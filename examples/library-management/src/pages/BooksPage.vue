<script setup lang="ts">
import { IButton, IEmpty, IPagination, ISelect, ITable, ITag, Modal, confirm, message } from '@ispa-tech/element-vue'
import { ref, useTemplateRef } from 'vue'
import { api } from '../api'
import BookActions from '../components/BookActions.vue'
import BookDialog from '../components/BookDialog.vue'
import LoadError from '../components/LoadError.vue'
import PageHeader from '../components/PageHeader.vue'
import SearchInput from '../components/SearchInput.vue'
import TablePanel from '../components/TablePanel.vue'
import { PAGE_SIZE, type BookRow } from '../data/api'
import { CATEGORIES } from '../domain/types'
import { PlusIcon } from '../icons'
import { useListQuery } from '../use-list-query'
import { keepFocus } from '../keep-focus'
import { useLoader } from '../use-loader'

const { query, apply, keepInRange } = useListQuery({ q: '', category: '', availability: '' })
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
async function saved() {
  editing.value = undefined
  // Quiet, so the row that has the focus stays in place.
  await reload({ quiet: true })
  // The edited book may no longer match the search.
  keepFocus(() => region.value)
}

function remove(book: BookRow) {
  if (book.onLoan) {
    Modal.warning({
      title: 'This book cannot be deleted',
      content: `${book.onLoan} ${book.onLoan === 1 ? 'copy is' : 'copies are'} on loan. Take ${book.onLoan === 1 ? 'it' : 'them'} back first.`,
      okText: 'Close',
    })
    return
  }
  confirm({
    title: `Delete “${book.title}”?`,
    content: 'This cannot be undone. The loan history keeps the entry as a removed book.',
    okText: 'Delete',
    okType: 'danger',
    onOk: async () => {
      try {
        await api.removeBook(book.id)
      } catch (error) {
        message.error((error as Error).message)
        throw error // the question stays open
      }
      message.success('Book deleted')
      await reload({ quiet: true })
      // The row and its button are gone. `confirm` has no after-close hook, and the page is inert until the
      // dialog has closed, so the focus moves one task later.
      setTimeout(() => region.value?.focus())
    },
  })
}

const columns = [
  { title: 'Book', key: 'book' },
  { title: 'Category', dataIndex: 'category', key: 'category', responsive: ['xl' as const] },
  { title: 'ISBN', dataIndex: 'isbn', key: 'isbn', responsive: ['xl' as const] },
  { title: 'On the shelf', key: 'copies', responsive: ['md' as const] },
  { title: 'Actions', key: 'actions', align: 'right' as const, responsive: ['md' as const] },
]
const bookOf = (record: unknown) => record as BookRow
</script>

<template>
  <PageHeader title="Books">
    <i-button variant="primary" :icon="PlusIcon" @click="editing = null">Add book</i-button>
  </PageHeader>

  <div role="search" class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-[1fr_12rem_12rem]">
    <SearchInput class="sm:col-span-2 md:col-span-1" :value="query.q" label="Search books" placeholder="Title, author or ISBN" @search="apply({ q: $event }, 'replace')" />
    <i-select aria-label="Category" :model-value="query.category" :options="categories" @update:model-value="apply({ category: String($event) })" />
    <i-select aria-label="Availability" :model-value="query.availability" :options="availability" @update:model-value="apply({ availability: String($event) })" />
  </div>
  <p class="mt-3 text-sm text-ink-muted" role="status" data-testid="count">{{ loading ? 'Loading books' : data ? `${data.total} ${data.total === 1 ? 'book' : 'books'}` : '' }}</p>

  <section ref="region" aria-label="Book list" tabindex="-1" class="mt-3">
    <LoadError v-if="failed" class="mb-3" message="The books did not load." @retry="reload()" />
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
          <template v-if="column.key === 'book'">
            <p class="font-medium wrap-anywhere">{{ bookOf(record).title }}</p>
            <p class="text-sm text-ink-muted">{{ bookOf(record).author }} · {{ bookOf(record).year }}</p>
            <p class="mt-1 text-sm md:hidden">
              <i-tag v-if="!bookOf(record).available" color="warning">{{ bookOf(record).copies ? 'All copies out' : 'No copies' }}</i-tag>
              <span v-else class="text-ink-muted">{{ bookOf(record).available }} of {{ bookOf(record).copies }} on the shelf</span>
            </p>
            <BookActions class="mt-2 md:hidden" :book="bookOf(record)" @edit="editing = bookOf(record).id" @remove="remove(bookOf(record))" />
          </template>
          <span v-else-if="column.key === 'isbn'" class="whitespace-nowrap tabular-nums">{{ bookOf(record).isbn }}</span>
          <template v-else-if="column.key === 'copies'">
            <span v-if="bookOf(record).available" class="whitespace-nowrap tabular-nums">{{ bookOf(record).available }} of {{ bookOf(record).copies }}</span>
            <i-tag v-else color="warning">{{ bookOf(record).copies ? 'All copies out' : 'No copies' }}</i-tag>
          </template>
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
