<script setup lang="ts">
import { ref } from 'vue'

const types = ref<Array<string | number>>(['church'])
const sort = ref<string | number | null>('near')
const place = [
  { value: 'church', label: 'Nhà thờ', count: 12 },
  { value: 'shrine', label: 'Đài Đức Mẹ', count: 4 },
  { value: 'chapel', label: 'Nhà nguyện' },
  { value: 'cathedral', label: 'Nhà thờ chính tòa', disabled: true },
]
const order = [
  { value: 'near', label: 'Gần tôi' },
  { value: 'name', label: 'Tên A-Z' },
]
const bar = Array.from({ length: 10 }, (_, i) => ({ value: i, label: `Giáo hạt ${i + 1}` }))
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <form method="get" action="/search" class="space-y-4" @submit.prevent>
      <i-chip-group v-model="types" name="type" label="Loại địa điểm" multiple :options="place" />
      <i-chip-group v-model="sort" name="sort" label="Sắp xếp" size="sm" :options="order" />
      <button type="submit" class="min-h-11 rounded-md bg-primary px-4 text-sm text-on-primary">Lọc</button>
    </form>
    <i-chip-group label="Giáo hạt" :hide-label="true" :wrap="false" :options="bar" :model-value="0" />
    <p class="text-sm text-ink" data-testid="out">{{ types.join(',') }} | {{ sort }}</p>
  </div>
</template>
