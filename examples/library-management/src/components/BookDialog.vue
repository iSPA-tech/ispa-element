<!-- Add or edit one book in a dialog. Closing it with unsaved values asks first. -->
<script setup lang="ts">
import { IButton, IForm, IFormItem, IInput, IInputNumber, IModal, IResult, ISelect, ISkeleton, IAlert, message, type ValidateErrorInfo } from '@ispa-tech/element-vue'
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { api } from '../api'
import { FieldError } from '../data/api'
import { now } from '../domain/dates'
import { ISBN_PATTERN } from '../domain/rules'
import { CATEGORIES, type BookInput } from '../domain/types'
import { useUnsaved } from '../use-unsaved'

/** `null` adds a book. */
const props = defineProps<{ bookId: string | null }>()
const emit = defineEmits<{ saved: []; close: [] }>()

const model = reactive<Partial<BookInput>>({ title: '', author: '', isbn: '', category: undefined, year: undefined, copies: 1 })
const initial = ref(JSON.stringify(model))
const dirty = computed(() => JSON.stringify(model) !== initial.value)
const state = ref<'loading' | 'failed' | 'missing' | 'ready'>('loading')
const saving = ref(false)
const saveError = ref('')
const refused = ref<Record<string, string>>({})
const root = ref<HTMLElement>()
let sending = false

const { mayLeave } = useUnsaved(() => dirty.value, () => sending)
async function close() {
  // While a save runs its answer is still on the way.
  if (!sending && (await mayLeave())) emit('close')
}

async function load() {
  state.value = 'loading'
  try {
    if (props.bookId !== null) {
      const book = await api.book(props.bookId)
      if (!book) return void (state.value = 'missing')
      const { title, author, isbn, category, year, copies } = book
      Object.assign(model, { title, author, isbn, category, year, copies })
      initial.value = JSON.stringify(model)
    }
    state.value = 'ready'
    await nextTick()
    root.value?.querySelector('input')?.focus()
  } catch {
    state.value = 'failed'
  }
}
void load()

// What the server said about a value goes away when the value changes.
for (const key of ['isbn', 'copies'] as const) watch(() => model[key], () => delete refused.value[key])

const thisYear = now().getFullYear()
const rules = {
  title: [{ required: true, whitespace: true, message: 'Enter the title' }],
  author: [{ required: true, whitespace: true, message: 'Enter the author' }],
  isbn: [
    { required: true, message: 'Enter the ISBN' },
    { pattern: ISBN_PATTERN, message: 'An ISBN has 13 digits and starts with 978 or 979' },
  ],
  category: [{ required: true, message: 'Choose a category' }],
  year: [{ required: true, type: 'number' as const, message: 'Enter the year' }],
  copies: [{ required: true, type: 'number' as const, message: 'Enter the number of copies' }],
}

async function onFinish(values: Record<string, unknown>) {
  if (sending) return
  sending = saving.value = true
  saveError.value = ''
  refused.value = {}
  try {
    const book = await api.saveBook(props.bookId, values as unknown as BookInput)
    initial.value = JSON.stringify(model)
    message.success(props.bookId === null ? `Added “${book.title}”` : 'Book saved')
    emit('saved')
  } catch (error) {
    if (error instanceof FieldError) {
      refused.value = { ...error.fields }
      await nextTick()
      root.value?.querySelector<HTMLElement>(`#book_${Object.keys(error.fields)[0]}`)?.focus()
    } else saveError.value = (error as Error).message
  } finally {
    sending = saving.value = false
  }
}
function onFinishFailed(info: ValidateErrorInfo) {
  if (info.outOfDate) saveError.value = 'The values changed while they were checked. Press Save again.'
}
</script>

<template>
  <i-modal :model-value="true" :title="bookId === null ? 'Add book' : 'Edit book'" :width="640" :footer="null" :closable="!saving" @cancel="close">
    <div ref="root">
      <i-skeleton v-if="state === 'loading'" :rows="6" />
      <i-result v-else-if="state !== 'ready'" status="error" :title="state === 'missing' ? 'This book no longer exists' : 'The book did not load'">
        <template #extra>
          <i-button @click="emit('close')">Close</i-button>
          <i-button v-if="state === 'failed'" variant="primary" @click="load">Retry</i-button>
        </template>
      </i-result>
      <i-form v-else name="book" :model="model" :rules="rules" layout="vertical" @finish="onFinish" @finish-failed="onFinishFailed">
        <i-alert v-if="saveError" variant="danger" :message="saveError" class="mb-4" />
        <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <i-form-item class="sm:col-span-2" label="Title" name="title" required>
            <i-input v-model="model.title" />
          </i-form-item>
          <i-form-item label="Author" name="author" required>
            <i-input v-model="model.author" />
          </i-form-item>
          <i-form-item label="ISBN" name="isbn" required validate-first :help="refused.isbn" :validate-status="refused.isbn ? 'error' : undefined">
            <i-input v-model="model.isbn" placeholder="978-…" />
          </i-form-item>
          <i-form-item label="Category" name="category" required>
            <i-select v-model="model.category" :options="CATEGORIES.map((c) => ({ value: c, label: c }))" placeholder="Choose a category" />
          </i-form-item>
          <div class="grid grid-cols-2 gap-x-4">
            <i-form-item label="Year" name="year" required>
              <i-input-number v-model="model.year" class="w-full" :min="1450" :max="thisYear" :precision="0" :controls="false" />
            </i-form-item>
            <i-form-item label="Copies" name="copies" required :help="refused.copies" :validate-status="refused.copies ? 'error' : undefined">
              <i-input-number v-model="model.copies" class="w-full" :min="0" :precision="0" />
            </i-form-item>
          </div>
        </div>
        <div class="flex flex-wrap justify-end gap-2">
          <i-button :disabled="saving" @click="close">Cancel</i-button>
          <i-button native-type="submit" variant="primary" :loading="saving">Save book</i-button>
        </div>
      </i-form>
    </div>
  </i-modal>
</template>
