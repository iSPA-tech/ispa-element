<script setup lang="ts">
import { ref } from 'vue'

const places = [
  { id: 1, name: 'France', children: [{ id: 11, name: 'Lyon' }, { id: 12, name: 'Nice', disabled: true }, { id: 13, name: 'Paris' }] },
  { id: 2, name: 'Japan', children: [{ id: 21, name: 'Kyoto' }, { id: 22, name: 'Osaka' }] },
  { id: 3, name: 'Singapore' },
]
const names = { label: 'name', value: 'id' }
const city = ref<number[] | undefined>([2, 22])
const searched = ref<number[] | undefined>(undefined)
const many = ref<number[][]>([])
const sizes = ['xs', 'sm', 'base', 'md', 'lg'] as const
const path = (value: unknown[] | undefined) => (value ? value.join(' > ') : '')
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="cas-single">
      <h2 id="cas-single" class="text-sm font-semibold">One path, a branch can be chosen too</h2>
      <i-cascader v-model="city" :options="places" :field-names="names" change-on-select placeholder="Choose an area" aria-label="Area" class="w-64" data-testid="city" />
      <p class="text-sm text-ink-muted" data-testid="city-value">Area: {{ path(city) }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="cas-search">
      <h2 id="cas-search" class="text-sm font-semibold">With search</h2>
      <i-cascader v-model="searched" :options="places" :field-names="names" show-search placeholder="Search for an area" aria-label="Search area" class="w-64" data-testid="search" />
      <p class="text-sm text-ink-muted" data-testid="search-value">Found: {{ path(searched) }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="cas-multi">
      <h2 id="cas-multi" class="text-sm font-semibold">Several paths</h2>
      <i-cascader v-model="many" multiple :options="places" :field-names="names" placeholder="Choose several" aria-label="Areas" class="w-80" data-testid="many" />
      <p class="text-sm text-ink-muted" data-testid="many-value">Areas: {{ many.map((p) => p.join('>')).join(' | ') }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="cas-states">
      <h2 id="cas-states" class="text-sm font-semibold">States</h2>
      <div class="flex flex-wrap gap-2">
        <i-cascader :model-value="[3]" :options="places" :field-names="names" disabled aria-label="Disabled" class="w-40" />
        <i-cascader :options="places" :field-names="names" status="error" placeholder="With an error" aria-label="With an error" class="w-40" />
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="cas-sizes">
      <h2 id="cas-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
      <div v-for="size in sizes" :key="size" class="flex items-center gap-2" :data-row="size">
        <i-cascader :model-value="[3]" :options="places" :field-names="names" :size="size" :aria-label="`Cascader ${size}`" class="w-36" />
        <i-input :model-value="size" :size="size" :aria-label="`Input ${size}`" class="w-28" />
        <i-button :size="size">Save</i-button>
      </div>
    </section>
  </div>
</template>
