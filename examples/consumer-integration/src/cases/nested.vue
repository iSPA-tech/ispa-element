<!-- A dialog over a dialog: while a book is edited, a second dialog adds a shelf, which the book then takes. -->
<script setup lang="ts">
import { IButton, IForm, IFormItem, IInput, IInputNumber, IModal, IPopconfirm, ISelect } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { request } from '../fake-api'

const shelves = ref([{ label: 'Shelf A', value: 1 }])
const book = reactive({ title: 'Sample book', shelfId: undefined as number | undefined })
const shelf = reactive({ name: '', width: undefined as number | undefined })
const bookOpen = ref(false)
const shelfOpen = ref(false)
const saving = ref('')
const needed = [{ required: true }]

async function saveBook() {
  saving.value = 'book'
  await request('save-book', book, () => null)
  saving.value = ''
  bookOpen.value = false
}
async function saveShelf() {
  saving.value = 'shelf'
  const value = await request('save-shelf', shelf, () => shelves.value.length + 1)
  shelves.value.push({ label: shelf.name, value })
  book.shelfId = value
  saving.value = ''
  shelfOpen.value = false
}
function clear() {
  shelf.name = ''
  shelf.width = undefined
}
</script>

<template>
  <main class="p-6"><i-button @click="bookOpen = true">Edit book</i-button></main>
  <i-modal v-model="bookOpen" title="Book" :footer="null">
    <i-form name="book" :model="book" layout="vertical" @finish="saveBook">
      <i-form-item label="Title" name="title" :rules="needed"><i-input v-model="book.title" /></i-form-item>
      <i-form-item label="Shelf" name="shelfId" :rules="needed"><i-select v-model="book.shelfId" :options="shelves" /></i-form-item>
      <div class="flex justify-end gap-2">
        <i-button @click="shelfOpen = true">New shelf</i-button>
        <i-button native-type="submit" variant="primary" :loading="saving === 'book'">Save book</i-button>
      </div>
    </i-form>
  </i-modal>
  <i-modal v-model="shelfOpen" title="Shelf" :footer="null">
    <i-form name="shelf" :model="shelf" layout="vertical" @finish="saveShelf">
      <i-form-item label="Name" name="name" :rules="needed"><i-input v-model="shelf.name" /></i-form-item>
      <i-form-item label="Width" name="width" :rules="needed"><i-input-number v-model="shelf.width" :min="0" /></i-form-item>
      <div class="flex justify-end gap-2">
        <i-popconfirm title="Clear both fields?" @confirm="clear"><i-button>Clear</i-button></i-popconfirm>
        <i-button native-type="submit" variant="primary" :loading="saving === 'shelf'">Save shelf</i-button>
      </div>
    </i-form>
  </i-modal>
</template>
