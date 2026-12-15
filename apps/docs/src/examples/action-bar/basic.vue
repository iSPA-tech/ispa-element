<script setup lang="ts">
import { computed, ref } from 'vue'

const rows = ['Annual report.pdf', 'Brand guidelines.pdf', 'Price list.xlsx']
const picked = ref<string[]>([])
const open = computed(() => picked.value.length > 0)
</script>

<template>
  <div class="grid gap-3 p-6 pb-28">
    <p class="text-sm/6 text-ink-muted">Pick one or more files and a bar with the next steps appears at the bottom.</p>
    <ul class="grid gap-2">
      <li v-for="row in rows" :key="row">
        <label class="flex items-center gap-3 text-sm text-ink">
          <input v-model="picked" type="checkbox" :value="row" class="size-4 rounded border-border-strong accent-primary" />
          {{ row }}
        </label>
      </li>
    </ul>
    <i-action-bar :model-value="open" variant="bulk" :count="picked.length">
      <template #actions>
        <button type="button" class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-on-primary">Download</button>
        <button type="button" class="rounded-md px-3 py-1.5 text-sm font-medium text-ink inset-ring inset-ring-border-strong" @click="picked = []">Clear</button>
      </template>
    </i-action-bar>
  </div>
</template>
