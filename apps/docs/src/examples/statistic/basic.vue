<script setup lang="ts">
import { ref } from 'vue'

const orders = ref(1280)
const revenue = ref(48500.5)
</script>

<template>
  <div class="space-y-4 p-6">
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <i-box><i-statistic title="Orders" :value="orders" data-testid="orders" /></i-box>
      <i-box><i-statistic title="Revenue" :value="revenue" :precision="2" prefix="$" /></i-box>
      <i-box><i-statistic title="Conversion" :value="12.4" :precision="1" suffix="%" :value-style="{ color: 'var(--color-success-ink)' }" /></i-box>
      <i-box><i-statistic title="Plan" value="Business" /></i-box>
    </div>
    <div class="flex flex-wrap gap-2">
      <i-button variant="primary" data-testid="add" @click="((orders += 345), (revenue += 12750.25))">Add sales</i-button>
      <i-button @click="((orders = 1280), (revenue = 48500.5))">Reset</i-button>
    </div>
  </div>
</template>
