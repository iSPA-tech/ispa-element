<!-- One book: its details, who has it now and who had it. -->
<script setup lang="ts">
import { IAlert, IBreadcrumb, IButton, ICard, IDescriptions, IDescriptionsItem, IEmpty, IResult } from '@ispa-tech/element-vue'
import { computed, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'
import BookDialog from '../components/BookDialog.vue'
import LoadError from '../components/LoadError.vue'
import LoansTable from '../components/LoansTable.vue'
import PageHeader from '../components/PageHeader.vue'
import RecordLoading from '../components/RecordLoading.vue'
import { formatDay } from '../domain/dates'
import { done } from '../notify'
import { useLoader } from '../use-loader'
import { useRemoveBook } from '../use-remove-book'

const props = defineProps<{ id: string }>()
const router = useRouter()
const { data, loading, failed, reload } = useLoader(() => props.id, () => api.bookPage(props.id))
const book = computed(() => data.value?.book)

watchEffect(() => book.value && (document.title = `${book.value.title} · Library Desk`))

/** Why the book cannot be lent now, and when a copy should come back. */
const refusal = computed(() => {
  if (!data.value || data.value.book.available) return ''
  const next = data.value.open[0]
  if (!next) return 'The library has no copy of this book.'
  return next.overdueDays ? `No copy is on the shelf. The next one was due on ${formatDay(next.due)}.` : `No copy is on the shelf. The next one is due on ${formatDay(next.due)}.`
})

const editing = ref(false)
function saved() {
  editing.value = false
  done('Book saved')
  void reload({ quiet: true })
}
const remove = useRemoveBook(() => router.push('/books'))
</script>

<template>
  <i-breadcrumb :items="[{ label: 'Books', to: '/books' }, { label: book?.title ?? 'Book' }]" />

  <!-- While the book loads, the page still has its level 1 heading. -->
  <h1 v-if="!book && data !== null" class="sr-only">Book</h1>
  <LoadError v-if="failed" class="mt-4" message="The book did not load." @retry="reload()" />
  <RecordLoading v-if="loading" />
  <i-result v-else-if="data === null" status="404" title="Book not found" sub-title="No book has this address." :heading-level="1">
    <template #extra><i-button variant="primary" @click="router.push('/books')">Back to books</i-button></template>
  </i-result>
  <div v-else-if="data && book" class="mt-2 space-y-6">
    <PageHeader :title="book.title">
      <i-button @click="remove(book)">Delete</i-button>
      <i-button @click="editing = true">Edit</i-button>
      <i-button variant="primary" :disabled="!book.available" @click="router.push({ path: '/lend', query: { book: book.id } })">Lend this book</i-button>
    </PageHeader>

    <i-alert v-if="refusal" variant="warning" :message="refusal" />

    <i-card>
      <i-descriptions class="-mb-4" :column="{ xs: 1, sm: 2, lg: 3 }">
        <i-descriptions-item label="Author">{{ book.author }}</i-descriptions-item>
        <i-descriptions-item label="Category">{{ book.category }}</i-descriptions-item>
        <i-descriptions-item label="Year">{{ book.year }}</i-descriptions-item>
        <i-descriptions-item label="ISBN"><span class="tabular-nums">{{ book.isbn }}</span></i-descriptions-item>
        <i-descriptions-item label="On the shelf">{{ book.available }} of {{ book.copies }}</i-descriptions-item>
        <i-descriptions-item label="Times lent">{{ data.open.length + data.history.length }}</i-descriptions-item>
      </i-descriptions>
    </i-card>

    <section aria-labelledby="on-loan">
      <h2 id="on-loan" class="text-base font-semibold">Who has it now</h2>
      <LoansTable class="mt-3" of="book" :rows="data.open" @changed="reload({ quiet: true })">
        <template #empty><i-empty simple :title="book.copies ? 'Every copy is on the shelf' : 'No copy to lend'" /></template>
      </LoansTable>
    </section>

    <section aria-labelledby="history">
      <h2 id="history" class="text-base font-semibold">Past loans</h2>
      <LoansTable class="mt-3" of="book" :rows="data.history" returned-view>
        <template #empty><i-empty simple title="No returns yet" /></template>
      </LoansTable>
    </section>
  </div>

  <BookDialog v-if="editing" :book-id="id" @saved="saved" @close="editing = false" />
</template>
