<script setup lang="ts">
import { IRangePicker } from '@ispa-tech/element-vue'
import { ref } from 'vue'

const stay = ref(['2026-12-10', '2026-12-14'])
</script>

<template>
  <!-- Strings in, strings out, written with `value-format`. -->
  <IRangePicker v-model="stay" value-format="YYYY-MM-DD" format="DD/MM/YYYY" aria-label="Stay" />
</template>
