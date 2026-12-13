<script setup lang="ts">
import { ref } from 'vue'

const status = ref('draft')
const statuses = [
  { label: 'Bản nháp', value: 'draft' },
  { label: 'Chờ duyệt', value: 'review', disabled: true },
  { label: 'Đã đăng', value: 'published' },
]
const view = ref('list')
const range = ref(7)
const sizes = ['xs', 'sm', 'base', 'md', 'lg'] as const
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="radio-options">
      <h2 id="radio-options" class="text-sm font-semibold">Radios from options, one disabled</h2>
      <i-radio-group v-model="status" :options="statuses" aria-labelledby="radio-options" />
      <p class="text-sm text-ink-muted" data-testid="status">Status: {{ status }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="radio-buttons">
      <h2 id="radio-buttons" class="text-sm font-semibold">Button segments, solid</h2>
      <i-radio-group v-model="view" button-style="solid" aria-labelledby="radio-buttons">
        <i-radio-button value="list">List</i-radio-button>
        <i-radio-button value="board">Board</i-radio-button>
        <i-radio-button value="calendar">Calendar</i-radio-button>
      </i-radio-group>
      <p class="text-sm text-ink-muted" data-testid="view">View: {{ view }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="radio-outline">
      <h2 id="radio-outline" class="text-sm font-semibold">Button segments from options, outline, beside a button</h2>
      <div v-for="size in sizes" :key="size" class="flex items-center gap-2" :data-row="size">
        <i-radio-group v-model="range" option-type="button" :size="size" :options="[{ label: '7d', value: 7 }, { label: '30d', value: 30 }, { label: '90d', value: 90 }]" :aria-label="`Range ${size}`" />
        <i-button :size="size">Reload</i-button>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="radio-disabled">
      <h2 id="radio-disabled" class="text-sm font-semibold">Disabled</h2>
      <i-radio-group model-value="a" disabled :options="['a', 'b']" aria-labelledby="radio-disabled" />
    </section>
  </div>
</template>
