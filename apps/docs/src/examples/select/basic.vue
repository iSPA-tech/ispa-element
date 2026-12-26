<script setup lang="ts">
import { ref } from 'vue'

const status = ref<string | undefined>('review')
const statuses = [
  { label: 'Draft', value: 'draft' },
  { label: 'In review', value: 'review' },
  { label: 'Published', value: 'published' },
  { label: 'Archived', value: 'archived', disabled: true },
]
const city = ref<number | undefined>(undefined)
const days = ref<string[]>(['mon'])
const dayOptions = [
  { label: 'Monday', value: 'mon' },
  { label: 'Tuesday', value: 'tue' },
  { label: 'Wednesday', value: 'wed' },
  { label: 'Thursday', value: 'thu' },
]
const keywords = ref<string[]>(['news'])
const sizes = ['xs', 'sm', 'base', 'md', 'lg'] as const
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="select-single">
      <h2 id="select-single" class="text-sm font-semibold">One value, with clear</h2>
      <i-select v-model="status" :options="statuses" allow-clear placeholder="Status" aria-label="Status" class="w-56" data-testid="status" />
      <p class="text-sm text-ink-muted" data-testid="status-value">Status: {{ status }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="select-search">
      <h2 id="select-search" class="text-sm font-semibold">Search, with option elements in groups</h2>
      <i-select v-model="city" show-search option-filter-prop="label" placeholder="Choose a city" aria-label="City" class="w-56" data-testid="city">
        <i-select-opt-group label="Europe">
          <i-select-option :value="1">Lisbon</i-select-option>
          <i-select-option :value="2">Paris</i-select-option>
        </i-select-opt-group>
        <i-select-opt-group label="South America">
          <i-select-option :value="3">Lima</i-select-option>
          <i-select-option :value="4" label="São Paulo"><strong>São Paulo</strong></i-select-option>
        </i-select-opt-group>
      </i-select>
      <p class="text-sm text-ink-muted" data-testid="city-value">City: {{ city }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="select-multiple">
      <h2 id="select-multiple" class="text-sm font-semibold">Several values, and tags</h2>
      <i-select v-model="days" mode="multiple" :options="dayOptions" placeholder="Days" aria-label="Days" class="w-80 max-w-full" data-testid="days" />
      <i-select v-model="keywords" mode="tags" :options="[]" :token-separators="[',']" placeholder="Keywords" aria-label="Keywords" class="w-80 max-w-full" data-testid="keywords" />
      <p class="text-sm text-ink-muted" data-testid="keywords-value">Keywords: {{ keywords.join(' | ') }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="select-states">
      <h2 id="select-states" class="text-sm font-semibold">States</h2>
      <div class="flex flex-wrap gap-2">
        <i-select model-value="draft" :options="statuses" disabled aria-label="Disabled" class="w-40" />
        <i-select :options="[]" loading placeholder="Loading" aria-label="Loading" class="w-40" />
        <i-select model-value="draft" :options="statuses" status="error" aria-label="With an error" class="w-40" />
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="select-sizes">
      <h2 id="select-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
      <div v-for="size in sizes" :key="size" class="flex items-center gap-2" :data-row="size">
        <i-select model-value="draft" :options="statuses" :size="size" :aria-label="`Select ${size}`" class="w-36" />
        <i-input :model-value="size" :size="size" :aria-label="`Input ${size}`" class="w-28" />
        <i-button :size="size">Save</i-button>
      </div>
    </section>
  </div>
</template>
