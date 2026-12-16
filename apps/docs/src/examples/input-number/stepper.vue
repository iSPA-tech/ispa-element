<script setup lang="ts">
import { ref } from 'vue'

const quantity = ref<number | null>(2)
const sizes = ['sm', 'base', 'lg'] as const
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="stepper-basic">
      <h2 id="stepper-basic" class="text-sm font-semibold">Quantity</h2>
      <i-input-number v-model="quantity" look="stepper" :min="1" :max="3" :precision="0" aria-label="Quantity" data-testid="quantity" />
      <p class="text-sm text-ink-muted" data-testid="quantity-value">Quantity: {{ quantity }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="stepper-sizes">
      <h2 id="stepper-sizes" class="text-sm font-semibold">Full width, large</h2>
      <div class="w-full" data-testid="column">
        <i-input-number :model-value="1" look="stepper" size="lg" :min="0" class="w-full" aria-label="Full width" data-testid="wide" />
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <i-input-number v-for="size in sizes" :key="size" :model-value="1" look="stepper" :size="size" :aria-label="`Size ${size}`" :data-size-example="size" />
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="stepper-states">
      <h2 id="stepper-states" class="text-sm font-semibold">States</h2>
      <i-input-number :model-value="5" look="stepper" disabled aria-label="Disabled" />
      <i-input-number :model-value="2" look="stepper" :controls="false" aria-label="No buttons" />
    </section>
  </div>
</template>
