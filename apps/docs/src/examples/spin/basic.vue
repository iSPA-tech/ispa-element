<script setup lang="ts">
import { ref } from 'vue'

const loading = ref(true)
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-3" aria-labelledby="spin-sizes">
      <h2 id="spin-sizes" class="text-sm font-semibold">Alone</h2>
      <div class="flex flex-wrap items-center gap-8">
        <i-spin size="small" />
        <i-spin />
        <i-spin size="large" />
        <i-spin tip="Loading orders" />
      </div>
    </section>

    <section class="space-y-3" aria-labelledby="spin-content">
      <h2 id="spin-content" class="text-sm font-semibold">Over content</h2>
      <i-spin :spinning="loading" tip="Refreshing">
        <i-box class="max-w-md">
          <h3 class="text-sm font-semibold">Monthly report</h3>
          <p class="text-sm text-ink-muted">While it loads, the content is dimmed and cannot be used.</p>
          <i-button data-testid="inside">Download</i-button>
        </i-box>
      </i-spin>
      <i-button data-testid="toggle" @click="loading = !loading">{{ loading ? 'Finish loading' : 'Load again' }}</i-button>
    </section>
  </div>
</template>
