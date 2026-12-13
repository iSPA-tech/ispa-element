<script setup lang="ts">
import { ref } from 'vue'

// 2,000 options: only the rows near the scroll position are in the document.
const parishes = Array.from({ length: 2000 }, (_, i) => ({ label: `Giáo xứ ${String(i + 1).padStart(4, '0')}`, value: i + 1 }))
const parish = ref<number | undefined>(1200)
</script>

<template>
  <div class="max-w-xl space-y-2 p-6">
    <h2 id="select-long" class="text-sm font-semibold">2,000 options with search</h2>
    <i-select v-model="parish" :options="parishes" show-search option-filter-prop="label" aria-labelledby="select-long" class="w-64" data-testid="parish" />
    <p class="text-sm text-ink-muted" data-testid="parish-value">Parish: {{ parish }}</p>
  </div>
</template>
