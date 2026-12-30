<script setup lang="ts">
import { ICheckboxGroup } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const days = ref(['mon'])
const options = [{ value: 'mon', label: 'Monday' }, { value: 'tue', label: 'Tuesday' }]
</script>

<template>
  <ICheckboxGroup v-model="days" :options="options" aria-label="Days" />
</template>
