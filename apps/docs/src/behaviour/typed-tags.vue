<script setup lang="ts">
import { IButton, IForm, IFormItem, ISelect } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

// Text that is typed in a select with `mode="tags"` and not entered, in a plain form and in an `IForm`.
const options = [{ label: 'News', value: 'news' }, { label: 'Closed', value: 'closed', disabled: true }]
const tags = ref<string[]>(['old'])
const several = ref<string[]>([])
const model = reactive({ tags: [] as string[] })
const sent = ref<string[]>([])
const finished = ref<string[]>([])
</script>

<template>
  <form data-testid="plain" @submit.prevent="sent.push(JSON.stringify(tags))">
    <ISelect v-model="tags" aria-label="Tags" mode="tags" :options="options" :token-separators="[',']" />
    <ISelect v-model="several" aria-label="Several" mode="multiple" show-search :options="options" />
    <button>Save</button>
  </form>
  <IForm :model="model" data-testid="form" @finish="finished.push(JSON.stringify($event))">
    <IFormItem label="Keywords" name="tags" :rules="[{ required: true, type: 'array', message: 'Enter a keyword' }]"><ISelect v-model="model.tags" mode="tags" :options="options" /></IFormItem>
    <IButton native-type="submit">Send</IButton>
  </IForm>
  <output data-testid="tags">{{ JSON.stringify(tags) }}</output>
  <output data-testid="several">{{ JSON.stringify(several) }}</output>
  <output data-testid="sent">{{ sent.join(' ') }}</output>
  <output data-testid="finished">{{ finished.join(' ') }}</output>
</template>
