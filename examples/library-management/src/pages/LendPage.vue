<!-- The lending desk: choose the reader, choose the book, check the dates, confirm. -->
<script setup lang="ts">
import { IAlert, IButton, ICard, IEmpty, IForm, IFormItem, ISelect, message, type ValidateErrorInfo } from '@ispa-tech/element-vue'
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'
import BookLink from '../components/BookLink.vue'
import DateField from '../components/DateField.vue'
import DueDate from '../components/DueDate.vue'
import LoadError from '../components/LoadError.vue'
import LoanActions from '../components/LoanActions.vue'
import PageHeader from '../components/PageHeader.vue'
import ReaderDialog from '../components/ReaderDialog.vue'
import type { ReaderRow } from '../data/api'
import { formatDay, today } from '../domain/dates'
import { borrowDateRefusal, dueDateFor, dueDateRefusal, earliestDue, LOAN_DAYS, LOAN_LIMIT } from '../domain/rules'
import { PlusIcon } from '../icons'
import { keepFocus } from '../keep-focus'
import { clearMessage, done } from '../notify'
import { showRefusal } from '../server-errors'
import { useLoader } from '../use-loader'
import { currentDay } from '../use-today'

const route = useRoute()
const router = useRouter()
const preset = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : undefined)

const model = reactive({ readerId: preset('reader'), bookId: preset('book'), borrowed: today(), due: dueDateFor(today()) })
// The due date follows the borrow date until the person chooses another one.
watch(() => model.borrowed, (day, before) => {
  if (day && (!before || model.due === dueDateFor(before))) model.due = dueDateFor(day)
})
// An untouched borrow date is today, also after midnight.
watch(currentDay, (day, before) => model.borrowed === before && (model.borrowed = day))
// The address keeps the choice, so it is still there after a visit elsewhere.
watch(() => [model.readerId, model.bookId], ([reader, book]) => router.replace({ query: { reader, book } }))

// Searches on the server. `useLoader` drops the answer of an older search.
const readerText = ref('')
const bookText = ref('')
const readers = useLoader(() => readerText.value, () => api.readers({ q: readerText.value, status: '', page: 1 }))
const books = useLoader(() => bookText.value, () => api.books({ q: bookText.value, category: '', availability: '', page: 1 }))
const reader = useLoader(() => model.readerId ?? '', () => (model.readerId ? api.reader(model.readerId) : Promise.resolve(null)))
const book = useLoader(() => model.bookId ?? '', () => (model.bookId ? api.book(model.bookId) : Promise.resolve(null)))

// An address can name a record that is gone. The raw id would stand in the field like a name.
watch(reader.data, (found) => {
  if (found !== null || !model.readerId) return
  model.readerId = undefined
  message.warning('That reader is not in the library')
})
watch(book.data, (found) => {
  if (found !== null || !model.bookId) return
  model.bookId = undefined
  message.warning('That book is not in the library')
})

// Only the loaded record of the chosen value counts, not the one chosen before.
const chosenReader = computed(() => (reader.data.value?.reader.id === model.readerId ? reader.data.value : null))
const chosenBook = computed(() => (book.data.value?.id === model.bookId ? book.data.value : null))

/**
 * With nothing typed, the chosen record is among the options: an address can name one that no search has shown yet, and
 * the field needs its label. That rows of an older search cannot be chosen is the work of `options-for` in the fields.
 */
function withChosen<T extends { id: string }>(typed: string, found: T[] = [], chosen?: T) {
  return !typed && chosen && !found.some((row) => row.id === chosen.id) ? [chosen, ...found] : found
}
const readerOptions = computed(() =>
  withChosen(readerText.value, readers.data.value?.rows, chosenReader.value?.reader).map((r) => ({
    value: r.id,
    label: r.name,
    description: `${r.card} · ${r.status === 'blocked' ? 'Blocked' : `${r.open} of ${LOAN_LIMIT} on loan`}`,
  })),
)
const bookOptions = computed(() =>
  withChosen(bookText.value, books.data.value?.rows, chosenBook.value ?? undefined).map((b) => ({
    value: b.id,
    label: b.title,
    description: `${b.author} · ${b.available ? `${b.available} of ${b.copies} on the shelf` : 'no copy on the shelf'}`,
    disabled: !b.available,
  })),
)

/** An emptied library: the form would look ready and could not be sent. */
const noBooks = computed(() => books.data.value?.all === 0)

/** A preselected book with no copy left is said at once, not only on submit. */
const bookTaken = computed(() => (chosenBook.value && !chosenBook.value.available ? 'No copy is on the shelf' : undefined))

const rules = computed(() => ({
  readerId: [
    { required: true, message: 'Choose a reader' },
    { validator: async () => { if (chosenReader.value?.refusal) throw new Error(chosenReader.value.refusal) } },
  ],
  bookId: [
    { required: true, message: 'Choose a book' },
    { validator: async () => { if (bookTaken.value) throw new Error(bookTaken.value) } },
  ],
  borrowed: [{ validator: async (_: unknown, value: unknown) => { const why = borrowDateRefusal(value, today()); if (why) throw new Error(why) } }],
  due: [{ validator: async (_: unknown, value: unknown) => { const why = dueDateRefusal(model.borrowed, value, today()); if (why) throw new Error(why) } }],
}))

/**
 * The value a field shows: nothing until the name of the chosen record is known, so that an address never puts an
 * internal id in the field while the record loads, or when it did not load. The model keeps the choice.
 */
const shown = (id: string | undefined, options: { value: string }[]) => (options.some((option) => option.value === id) ? id : undefined)
const lists = [readers, books, reader, book]
const failedToLoad = computed(() => lists.some((list) => list.failed.value))
const retry = () => lists.forEach((list) => list.failed.value && void list.reload())

/** Why the text of a date field is not its value. */
const unread = reactive({ borrowed: '', due: '' })

/** What pressing the button will do, or why it will not. */
const summary = computed(() => {
  if ((model.readerId && !chosenReader.value) || (model.bookId && !chosenBook.value))
    return reader.failed.value || book.failed.value ? 'The reader or the book could not be loaded. Press Retry.' : 'Loading the reader and the book…'
  if (!chosenReader.value) return chosenBook.value ? 'Choose a reader.' : 'Choose a reader and a book.'
  if (!chosenBook.value) return 'Choose a book.'
  if (chosenReader.value.refusal || !chosenBook.value.available) return 'This loan cannot be made.'
  // A field that holds a refused text still has its last value in the model: naming that date would mislead.
  if (unread.borrowed || unread.due) return 'Correct the date first.'
  const why = borrowDateRefusal(model.borrowed, today()) ?? dueDateRefusal(model.borrowed, model.due, today())
  if (why) return `${why}.`
  return `${chosenReader.value.reader.name} takes “${chosenBook.value.title}” until ${formatDay(model.due)}.`
})

const saving = ref(false)
const saveError = ref('')
const root = ref<HTMLElement>()
const form = ref<InstanceType<typeof IForm>>()
let sending = false

/** The desk goes on at the first field that is still open. */
const goTo = (name: 'readerId' | 'bookId') => root.value?.querySelector<HTMLElement>(`#lend_${name}`)?.focus()
onMounted(() => {
  if (!model.readerId) goTo('readerId')
  else if (!model.bookId) goTo('bookId')
})

/** Someone without a card yet: the new reader is chosen at once. */
const adding = ref(false)
function added(created: ReaderRow) {
  adding.value = false
  done(`Added ${created.name}, card ${created.card}`)
  model.readerId = created.id
  void readers.reload({ quiet: true })
  // The dialog has left the page and has given the focus back to its button.
  void nextTick(() => goTo('bookId'))
}

async function lend(values: Record<string, unknown>) {
  if (sending) return
  sending = saving.value = true
  saveError.value = ''
  clearMessage()
  const input = values as { readerId: string; bookId: string; borrowed: string; due: string }
  const title = chosenBook.value?.title
  const name = chosenReader.value?.reader.name
  try {
    await api.lend(input)
    done(`Lent “${title}” to ${name}`)
    // The reader stays, for the next book of the same person.
    // Unless the next book was already chosen while this one was saved.
    const next = model.bookId === input.bookId
    if (next) {
      model.bookId = undefined
      bookText.value = ''
    }
    await Promise.all([reader.reload({ quiet: true }), books.reload({ quiet: true }), readers.reload({ quiet: true })])
    await nextTick()
    if (next) goTo('bookId')
  } catch (error) {
    saveError.value = showRefusal(form.value, error, values)
  } finally {
    sending = saving.value = false
  }
}
function failed(info: ValidateErrorInfo) {
  if (info.outOfDate) saveError.value = 'The values changed while they were checked. Confirm again.'
}

const firstDue = computed(() => earliestDue(model.borrowed, currentDay.value))
const panel = ref<HTMLElement>()
async function returnedFromPanel() {
  await Promise.all([reader.reload({ quiet: true }), books.reload({ quiet: true }), book.reload({ quiet: true })])
  keepFocus(() => panel.value)
}
</script>

<template>
  <PageHeader title="Lend a book">
    <i-button :icon="PlusIcon" @click="adding = true">Add reader</i-button>
  </PageHeader>

  <div class="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <i-card>
      <div ref="root">
        <LoadError v-if="failedToLoad" class="mb-4" message="The lists did not load." @retry="retry" />
        <i-form ref="form" name="lend" :model="model" :rules="rules" layout="vertical" @finish="lend" @finish-failed="failed">
          <i-alert v-if="noBooks" variant="info" class="mb-4" message="There are no books to lend yet.">
            <template #action><i-button size="sm" @click="router.push('/books')">Go to Books</i-button></template>
          </i-alert>
          <i-alert v-if="saveError" variant="danger" :message="saveError" class="mb-4" />
          <i-form-item label="Reader" name="readerId" required :help="chosenReader?.refusal ?? undefined" :validate-status="chosenReader?.refusal ? 'error' : undefined">
            <i-select
              :model-value="shown(model.readerId, readerOptions)"
              @update:model-value="model.readerId = $event as string | undefined"
              show-search
              allow-clear
              :filter-option="false"
              :loading="readers.loading.value"
              :options="readerOptions"
              :options-for="readers.answered.value"
              placeholder="Type a name or card number"
              :not-found-content="readers.loading.value ? 'Searching…' : 'No reader matches'"
              @search="readerText = $event"
              @dropdown-visible-change="!$event && (readerText = '')"
            />
          </i-form-item>
          <i-form-item label="Book" name="bookId" required :help="bookTaken" :validate-status="bookTaken ? 'error' : undefined">
            <i-select
              :model-value="shown(model.bookId, bookOptions)"
              @update:model-value="model.bookId = $event as string | undefined"
              show-search
              allow-clear
              :filter-option="false"
              :loading="books.loading.value"
              :options="bookOptions"
              :options-for="books.answered.value"
              placeholder="Type a title, author or ISBN"
              :not-found-content="books.loading.value ? 'Searching…' : 'No book matches'"
              @search="bookText = $event"
              @dropdown-visible-change="!$event && (bookText = '')"
            />
          </i-form-item>
          <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <i-form-item label="Borrow date" name="borrowed" required :extra="`${formatDay(currentDay)} or earlier`">
              <DateField v-model="model.borrowed" :max="currentDay" @problem="unread.borrowed = $event" />
            </i-form-item>
            <i-form-item label="Due date" name="due" required :extra="`${formatDay(firstDue)} or later. Usually ${LOAN_DAYS} days.`">
              <DateField v-model="model.due" :min="firstDue" @problem="unread.due = $event" />
            </i-form-item>
          </div>
          <div class="flex flex-col gap-3 border-t border-border pt-4">
            <p class="min-w-0 text-sm text-ink-muted wrap-anywhere" role="status" data-testid="summary">
              {{ summary }}
            </p>
            <i-button class="self-end" native-type="submit" variant="primary" :loading="saving">Confirm loan</i-button>
          </div>
        </i-form>
      </div>
    </i-card>

    <section ref="panel" aria-label="Books of the reader" tabindex="-1">
      <i-card>
        <template #title><h2 class="text-base font-semibold">{{ chosenReader ? `${chosenReader.reader.name}’s books` : 'Reader’s books' }}</h2></template>
        <LoadError v-if="reader.failed.value" message="The reader did not load." @retry="reader.reload()" />
        <i-empty v-else-if="!chosenReader" simple :title="model.readerId && reader.loading.value ? 'Loading' : 'No reader chosen'" />
        <template v-else>
          <i-alert v-if="chosenReader.reader.overdue" variant="warning" class="mb-3" :message="`${chosenReader.reader.overdue} overdue: ask for ${chosenReader.reader.overdue === 1 ? 'it' : 'them'} back.`" />
          <i-empty v-if="!chosenReader.open.length" simple title="No books on loan" />
          <ul v-else role="list" class="divide-y divide-border">
            <li v-for="loan in chosenReader.open" :key="loan.id" class="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
              <BookLink :id="loan.bookId" class="text-sm" :title="loan.title" :removed="loan.removed" />
              <div class="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
                <span>Due <DueDate :loan="loan" /></span>
                <LoanActions class="ml-auto" :loan="loan" @changed="returnedFromPanel" />
              </div>
            </li>
          </ul>
        </template>
      </i-card>
    </section>
  </div>

  <ReaderDialog v-if="adding" :reader-id="null" @saved="added" @close="adding = false" />
</template>
