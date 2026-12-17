<script setup lang="ts">
import { ref } from 'vue'

const PRESETS = ['#81300e', '#1d4ed8', '#15803d', '#b45309', '#7e22ce', '#0f172a']
const brand = ref('#81300e')
</script>

<template>
  <div class="grid max-w-sm gap-8 p-6">
    <section class="grid gap-2">
      <h3 class="m-0 text-sm font-semibold text-ink">Brand color</h3>
      <i-color-input v-model="brand" :presets="PRESETS" contrast-with="#ffffff" name="brand" />
      <p class="m-0 text-sm text-ink-muted" data-testid="value">Current color: {{ brand || 'none' }}</p>
    </section>
    <section class="grid gap-2">
      <h3 class="m-0 text-sm font-semibold text-ink">Too light for text</h3>
      <i-color-input model-value="#9ca3af" contrast-with="#ffffff" size="md" />
    </section>
    <section class="grid gap-2">
      <h3 class="m-0 text-sm font-semibold text-ink">Locked</h3>
      <i-color-input model-value="#1d4ed8" :presets="PRESETS" contrast-with="#ffffff" size="sm" disabled />
    </section>
  </div>
</template>
