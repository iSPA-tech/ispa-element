<script setup lang="ts">
import { IAutoComplete, ISelect } from '@ispa-tech/element-vue'
import { ref } from 'vue'
import { find, kind, signal, tools, type Person } from './server-search.ts'

const value = ref<unknown>(kind === 'multiple' || kind === 'tags' ? [] : undefined)
const text = ref('')
const options = ref<Person[]>(find(''))
const answered = ref('')
const loading = ref(false)
const sent = ref(0)

function search(query: string) {
  tools.asked.push(query)
  text.value = query
  loading.value = true
}
tools.answer = (query) => {
  options.value = find(query)
  answered.value = query
  loading.value = false
}
tools.same = (query) => {
  answered.value = query
  loading.value = false
}
tools.fail = () => (loading.value = false)
const here = ref(true)
tools.leave = () => (here.value = false)
</script>

<template>
  <form v-if="here" @submit.prevent="sent++">
    <IAutoComplete v-if="kind === 'auto'" v-model="value as string" aria-label="Person" :options="options" :filter-option="false" :options-for="signal === 'query' ? answered : undefined" @search="search" />
    <ISelect
      v-else
      v-model="value as string"
      aria-label="Person"
      show-search
      allow-clear
      :mode="kind === 'select' ? '' : kind"
      :filter-option="false"
      :options="options"
      :loading="signal !== 'none' && loading"
      :options-for="signal === 'query' ? answered : undefined"
      @search="search"
    />
    <output data-testid="value">{{ JSON.stringify(value ?? null) }}</output>
    <output data-testid="sent">{{ sent }}</output>
  </form>
</template>
