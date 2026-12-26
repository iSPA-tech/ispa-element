<script setup lang="ts">
import { ref } from 'vue'

const types = ref<Array<string | number>>(['church'])
const sort = ref<string | number | null>('near')
const place = [
  { value: 'church', label: 'Church', count: 12 },
  { value: 'shrine', label: 'Shrine', count: 4 },
  { value: 'chapel', label: 'Chapel' },
  { value: 'cathedral', label: 'Cathedral', disabled: true },
]
const order = [
  { value: 'near', label: 'Near me' },
  { value: 'name', label: 'Name A-Z' },
]
const bar = Array.from({ length: 10 }, (_, i) => ({ value: i, label: `Deanery ${i + 1}` }))
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <form method="get" action="/search" class="space-y-4" @submit.prevent>
      <i-chip-group v-model="types" name="type" label="Type of place" multiple :options="place" />
      <i-chip-group v-model="sort" name="sort" label="Sort by" size="sm" :options="order" />
      <button type="submit" class="min-h-11 rounded-md bg-primary px-4 text-sm text-on-primary">Filter</button>
    </form>
    <i-chip-group label="Deanery" :hide-label="true" :wrap="false" :options="bar" :model-value="0" />
    <p class="text-sm text-ink" data-testid="out">{{ types.join(',') }} | {{ sort }}</p>
  </div>
</template>
