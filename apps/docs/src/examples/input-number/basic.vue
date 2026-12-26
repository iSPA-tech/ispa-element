<script setup lang="ts">
import { ref } from 'vue'

const quantity = ref<number | null>(3)
const price = ref<number | null>(1250000)
const ratio = ref<number | null>(0.5)
const weight = ref<number | null>(12)
const money = (value: number | string) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const digits = (text: string) => text.replace(/[^\d.-]/g, '')
const sizes = ['xs', 'sm', 'base', 'md', 'lg'] as const
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="number-basic">
      <h2 id="number-basic" class="text-sm font-semibold">Limits and step</h2>
      <i-input-number v-model="quantity" :min="1" :max="10" aria-label="Quantity" data-testid="quantity" />
      <p class="text-sm text-ink-muted" data-testid="quantity-value">Quantity: {{ quantity }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="number-format">
      <h2 id="number-format" class="text-sm font-semibold">Precision, formatter and addon</h2>
      <i-input-number v-model="ratio" :min="0" :max="1" :step="0.05" :precision="2" aria-label="Ratio" data-testid="ratio" />
      <i-input-number v-model="price" :min="0" :step="1000" :formatter="money" :parser="digits" addon-after="USD" class="w-48" aria-label="Price" />
      <i-input-number v-model="weight" addon-after="kg" class="w-36" aria-label="Weight" />
    </section>

    <section class="space-y-2" aria-labelledby="number-states">
      <h2 id="number-states" class="text-sm font-semibold">States</h2>
      <i-input-number :model-value="5" disabled aria-label="Disabled" />
      <i-input-number :model-value="99" status="error" aria-label="With an error" />
    </section>

    <section class="space-y-2" aria-labelledby="number-sizes">
      <h2 id="number-sizes" class="text-sm font-semibold">Sizes</h2>
      <div class="flex flex-wrap items-center gap-2">
        <i-input-number v-for="size in sizes" :key="size" :model-value="1" :size="size" :aria-label="`Size ${size}`" :data-size-example="size" />
      </div>
    </section>
  </div>
</template>
