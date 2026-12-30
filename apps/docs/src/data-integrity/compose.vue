<script setup lang="ts">
import { IAutoComplete, IEditableText, IForm, IFormItem, IInput, IModal, ISelect, ITextarea } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { emptyCard, expose, READERS, saved, signal } from './readers.ts'
import { modelIs, send } from './record.ts'
import { searcher, type Option } from './searching.ts'

const model = reactive({ ...emptyCard(), author: '' })
modelIs(() => model)
const renders = ref(0)
const dialog = ref(false)
const books = ref<Option[]>([])
const busy = ref(false)
const search = searcher((found) => (books.value = found), (on) => (busy.value = on))
const authors = ref<Option[]>([])
const searchAuthors = searcher((found) => (authors.value = found), () => {})
expose({ again: () => renders.value++, show: () => (dialog.value = true) })
</script>

<template>
  <output>{{ renders }}</output>
  <IForm :model="model" layout="vertical" aria-label="Card" @finish="send">
    <p><button type="submit">Save</button></p>
    <IFormItem label="Title" name="title"><IInput v-model="model.title" name="title" show-count :data-renders="renders" /></IFormItem>
    <IFormItem label="Note" name="note"><ITextarea v-model="model.note" name="note" show-count :data-renders="renders" /></IFormItem>
    <IFormItem label="Reader" name="reader"><ISelect v-model="model.reader" :options="READERS" show-search option-filter-prop="label" aria-label="Reader" :data-renders="renders" /></IFormItem>
    <IFormItem label="Tags" name="tags"><ISelect v-model="model.tags" mode="tags" :options="[]" aria-label="Tags" /></IFormItem>
    <IFormItem label="Book" name="book"><ISelect v-model="model.book" :options="books" :loading="signal && busy" show-search :filter-option="false" aria-label="Book" @search="search" /></IFormItem>
    <IFormItem label="Author" name="author"><IAutoComplete v-model="model.author" :options="authors" :filter-option="false" aria-label="Author" @search="searchAuthors" /></IFormItem>
  </IForm>
  <IEditableText model-value="Thư viện" label="Shelf" @save="(value, done) => (saved.push(value), done())" />
  <IModal v-model="dialog" title="Dialog"><input aria-label="Inside" /></IModal>
</template>
