<script setup lang="ts">
import { IDatePicker } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const due = ref('2026-12-14')
</script>

<template>
  <!-- A string in, a string out, written with `value-format`. -->
  <IDatePicker v-model="due" value-format="YYYY-MM-DD" format="DD/MM/YYYY" aria-label="Due date" />
</template>
