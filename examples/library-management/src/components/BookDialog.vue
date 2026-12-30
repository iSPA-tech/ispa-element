<script setup lang="ts">
import { IFormItem, IInput, IInputNumber, ISelect } from '@ispa-tech/element-vue'
import { reactive } from 'vue'
import { api } from '../api'
import type { BookRow } from '../data/api'
import { now } from '../domain/dates'
import { FIRST_YEAR, ISBN_PATTERN } from '../domain/rules'
import { CATEGORIES, type BookInput } from '../domain/types'
import RecordDialog from './RecordDialog.vue'

/** `null` adds a book. */
const props = defineProps<{ bookId: string | null }>()
defineEmits<{ saved: [book: BookRow]; close: [] }>()

const model = reactive<Partial<BookInput>>({ title: '', author: '', isbn: '', category: undefined, year: undefined, copies: 1 })
async function load() {
  if (props.bookId === null) return {}
  const book = await api.book(props.bookId)
  if (!book) return null
  const { title, author, isbn, category, year, copies } = book
  return { title, author, isbn, category, year, copies }
}

const thisYear = now().getFullYear()
const rules = {
  title: [{ required: true, whitespace: true, message: 'Enter the title' }],
  author: [{ required: true, whitespace: true, message: 'Enter the author' }],
  isbn: [
    { required: true, message: 'Enter the ISBN' },
    { pattern: ISBN_PATTERN, message: 'An ISBN has 13 digits and starts with 978 or 979' },
  ],
  category: [{ required: true, message: 'Choose a category' }],
  year: [
    { required: true, type: 'number', message: 'Enter the year' },
    { type: 'number', min: FIRST_YEAR, max: thisYear, message: `From ${FIRST_YEAR} to ${thisYear}` },
  ],
  copies: [{ required: true, type: 'number', message: 'Enter the copies' }],
}
</script>

<template>
  <RecordDialog
    v-slot="{ field }"
    :title="bookId === null ? 'Add book' : 'Edit book'"
    noun="book"
    :model="model"
    :rules="rules"
    :fields="['title', 'author', 'isbn', 'category', 'year', 'copies']"
    :load="load"
    :save="(values: BookInput) => api.saveBook(bookId, values)"
    @saved="$emit('saved', $event)"
    @close="$emit('close')"
  >
    <i-form-item class="sm:col-span-2" label="Title" name="title" required>
      <i-input v-model="model.title" />
    </i-form-item>
    <i-form-item label="Author" name="author" required>
      <i-input v-model="model.author" />
    </i-form-item>
    <i-form-item label="ISBN" name="isbn" required validate-first v-bind="field('isbn')">
      <i-input v-model="model.isbn" placeholder="978-…" />
    </i-form-item>
    <i-form-item label="Category" name="category" required>
      <i-select v-model="model.category" :options="CATEGORIES.map((c) => ({ value: c, label: c }))" placeholder="Choose a category" />
    </i-form-item>
    <div class="grid grid-cols-2 gap-x-4">
      <!-- No `min` and `max` on the field: it would turn a mistyped year into another one without a word. -->
      <i-form-item label="Year" name="year" required validate-first v-bind="field('year')">
        <i-input-number v-model="model.year" class="w-full" :precision="0" :controls="false" />
      </i-form-item>
      <i-form-item label="Copies" name="copies" required v-bind="field('copies')">
        <i-input-number v-model="model.copies" class="w-full" :min="0" :precision="0" />
      </i-form-item>
    </div>
  </RecordDialog>
</template>
