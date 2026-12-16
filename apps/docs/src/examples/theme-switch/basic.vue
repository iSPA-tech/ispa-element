<script setup lang="ts">
import { ref } from 'vue'

const last = ref('')
</script>

<template>
  <div class="grid max-w-md justify-items-start gap-6 p-6">
    <p class="text-xs text-ink-muted">Segmented</p>
    <i-theme-switch data-testid="segmented" @change="last = $event" />
    <p class="text-xs text-ink-muted">Toggle</p>
    <i-theme-switch variant="toggle" data-testid="toggle" />
    <p class="text-sm text-ink" data-testid="last">Last choice: {{ last || 'none' }}</p>
  </div>
</template>
