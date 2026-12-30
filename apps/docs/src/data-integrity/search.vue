<script setup lang="ts">
import { IForm, IFormItem, ISelect } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'
import { modelIs, send } from './record.ts'
import { searcher, type Option } from './searching.ts'

const model = reactive<{ book: string | null }>({ book: null })
modelIs(() => model)
const options = ref<Option[]>([])
const loading = ref(false)
const search = searcher((found) => (options.value = found), (on) => (loading.value = on))
</script>

<template>
  <IForm :model="model" layout="vertical" aria-label="Lend" @finish="send">
    <p><button type="submit">Save</button></p>
    <IFormItem label="Book" name="book"><ISelect v-model="model.book" :options="options" :loading="loading" show-search :filter-option="false" aria-label="Book" @search="search" /></IFormItem>
  </IForm>
</template>
