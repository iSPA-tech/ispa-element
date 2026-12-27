<!-- A course: two counts, a level whose value is a number, and a list of tags. -->
<script setup lang="ts">
import { IFormItem, IInput, IInputNumber, ISelect } from '@ispa-tech/element-vue'
import EditScreen from '../EditScreen.vue'
import { createStore } from '../fake-api'

type Course = { id: number; name: string; questions: number | null; minutes: number | null; levelId: number | null; tagIds: number[] }
const store = createStore<Course>([
  { id: 1, name: 'Sample course', questions: 20, minutes: 45, levelId: 0, tagIds: [1] },
  { id: 2, name: 'Empty course', questions: null, minutes: null, levelId: null, tagIds: [] },
])
const levels = ['Basic', 'Middle', 'Advanced'].map((label, value) => ({ label, value }))
const tags = ['Reading', 'Writing', 'Listening'].map((label, i) => ({ label, value: i + 1 }))
const rules = {
  name: [{ required: true, message: 'Enter a name', trigger: 'blur' }],
  questions: [{ required: true, message: 'Enter the number of questions', trigger: 'blur' }],
  minutes: [{ required: true, message: 'Enter the minutes', trigger: 'blur' }],
  levelId: [{ required: true, message: 'Choose a level', trigger: 'change' }],
  tagIds: [{ required: true, message: 'Choose a tag', trigger: 'change' }],
}
</script>

<template>
  <edit-screen title="course" :columns="[{ title: 'Name', dataIndex: 'name' }, { title: 'Questions', dataIndex: 'questions' }]" :store="store" :rules="rules">
    <template #default="{ draft }">
      <i-form-item label="Name" name="name"><i-input v-model="draft.name" /></i-form-item>
      <i-form-item label="Questions" name="questions"><i-input-number v-model="draft.questions" :min="1" :max="200" class="w-full" /></i-form-item>
      <i-form-item label="Minutes" name="minutes"><i-input-number v-model="draft.minutes" :min="1" class="w-full" /></i-form-item>
      <i-form-item label="Level" name="levelId"><i-select v-model="draft.levelId as number" :options="levels" /></i-form-item>
      <i-form-item label="Tags" name="tagIds"><i-select v-model="draft.tagIds" mode="multiple" :options="tags" /></i-form-item>
    </template>
  </edit-screen>
</template>
