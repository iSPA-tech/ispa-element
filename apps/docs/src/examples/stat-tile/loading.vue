<script setup lang="ts">
import { ref } from 'vue'

const loading = ref(true)
</script>

<template>
  <div class="space-y-4 p-6">
    <p class="text-sm text-ink-muted">
      While loading, a block stands in for the value. The label stays, so the layout does not jump.
    </p>
    <i-stat-strip :cols="3">
      <i-stat-tile label="Orders" :value="1284" :delta="8.1" :loading="loading" />
      <i-stat-tile label="Revenue" :value="48500000" format="currency" :loading="loading" />
      <i-stat-tile label="Waiting for shipment" :value="23" tone="warning" badge="Ship today" :loading="loading" />
    </i-stat-strip>
    <div class="grid gap-3 sm:grid-cols-2">
      <i-stat-tile label="Always loading" :value="0" loading description="The description stays visible" />
      <i-stat-tile label="Loaded" :value="512" description="For comparison" />
    </div>
    <i-button @click="loading = !loading">{{ loading ? 'Show figures' : 'Show loading state' }}</i-button>
  </div>
</template>
