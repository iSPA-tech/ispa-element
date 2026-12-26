<script setup lang="ts">
import { ref } from 'vue'

const period = ref('week')
const periods = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' },
  { label: 'Quarter', value: 'quarter', disabled: true },
  { label: 'Year', value: 'year' },
]

const sizes = ['xs', 'sm', 'base', 'md', 'lg'] as const
const view = ref('list')
const views = [
  { label: 'List', value: 'list' },
  { label: 'Board', value: 'board' },
]

// The indicator is measured, so labels of any length work.
const cycle = ref('monthly')
const cycles = [
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly (save 20%)', value: 'yearly' },
]
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="segmented-period">
      <h2 id="segmented-period" class="text-sm font-semibold">Five options, one disabled</h2>
      <i-segmented v-model="period" :options="periods" aria-label="Reporting period" />
      <p class="text-sm text-ink-muted" data-testid="period">Showing: {{ period }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="segmented-small">
      <h2 id="segmented-small" class="text-sm font-semibold">Sizes</h2>
      <div class="flex flex-wrap items-center gap-3">
        <i-segmented v-for="size in sizes" :key="size" v-model="view" :options="views" :size="size" :aria-label="size === 'xs' ? 'View' : `Layout, ${size}`" />
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="segmented-long">
      <h2 id="segmented-long" class="text-sm font-semibold">Long labels</h2>
      <i-segmented v-model="cycle" :options="cycles" aria-label="Billing cycle" />
    </section>
  </div>
</template>
