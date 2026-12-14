<script setup lang="ts">
import { ref } from 'vue'

const score = ref(3)
const half = ref(2.5)
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="rate-input">
      <h2 id="rate-input" class="text-sm font-semibold">Give a score</h2>
      <i-rate v-model="score" aria-labelledby="rate-input" class="text-xl" data-testid="score" />
      <p class="text-sm text-ink-muted" data-testid="score-value">Score: {{ score }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="rate-half">
      <h2 id="rate-half" class="text-sm font-semibold">Half stars, and no clearing</h2>
      <i-rate v-model="half" allow-half :allow-clear="false" aria-labelledby="rate-half" class="text-xl" data-testid="half" />
      <p class="text-sm text-ink-muted" data-testid="half-value">Half: {{ half }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="rate-read">
      <h2 id="rate-read" class="text-sm font-semibold">Read only, at three sizes</h2>
      <div class="flex flex-wrap items-center gap-4" data-testid="read">
        <i-rate :model-value="4.5" disabled allow-half class="text-base" />
        <i-rate :model-value="3" disabled class="text-sm" />
        <i-rate :model-value="1" disabled :count="3" class="text-xs" />
      </div>
    </section>
  </div>
</template>
