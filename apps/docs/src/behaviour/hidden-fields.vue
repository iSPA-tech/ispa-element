<script setup lang="ts">
import { ICollapse, ICollapsePanel, IForm, IFormItem, IInput, ITabPanel, ITabs } from '@ispa-tech/element-vue'
import { reactive, ref } from 'vue'

// Required fields in a closed collapse panel, in a tab that is not shown, and, with `&title`, one that is always there and comes last.
const model = reactive({ code: '', note: '', title: '' })
const open = ref<string[]>([])
const tab = ref('main')
const title = new URLSearchParams(location.search).has('title')
const form = ref<InstanceType<typeof IForm>>()
Object.assign(window, { refuse: () => form.value!.setFieldErrors({ note: ['Too short'] }) })
</script>

<template>
  <button type="button" @click="tab = 'notes'">Show notes</button>
  <button type="button" @click="tab = 'main'">Show main</button>
  <IForm ref="form" :model="model" name="hidden" layout="vertical">
    <ICollapse v-model="open">
      <ICollapsePanel key="more" header="More" force-render>
        <IFormItem label="Code" name="code" required><IInput v-model="model.code" /></IFormItem>
      </ICollapsePanel>
    </ICollapse>
    <ITabs v-model="tab">
      <ITabPanel key="main" tab="Main">Nothing to fill in</ITabPanel>
      <ITabPanel key="notes" tab="Notes"><IFormItem label="Note" name="note" required><IInput v-model="model.note" /></IFormItem></ITabPanel>
    </ITabs>
    <IFormItem v-if="title" label="Title" name="title" required><IInput v-model="model.title" /></IFormItem>
    <button type="submit">Save</button>
  </IForm>
</template>
