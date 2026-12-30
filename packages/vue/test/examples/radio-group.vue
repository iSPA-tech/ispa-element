<script setup lang="ts">
import { IRadioGroup } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const status = ref('draft')
const options = [{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }]
</script>

<template>
  <IRadioGroup v-model="status" :options="options" aria-label="Status" />
</template>
