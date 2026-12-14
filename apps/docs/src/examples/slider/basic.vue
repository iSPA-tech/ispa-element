<script setup lang="ts">
import { ref } from 'vue'

const answer = ref(3)
const volume = ref(40)
const finished = ref<number | null>(null)
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="sl-scale">
      <h2 id="sl-scale" class="text-sm font-semibold">A scale from 1 to 5</h2>
      <i-slider v-model="answer" :min="1" :max="5" aria-labelledby="sl-scale" data-testid="scale" />
      <p class="text-sm text-ink-muted" data-testid="scale-value">Answer: {{ answer }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="sl-volume">
      <h2 id="sl-volume" class="text-sm font-semibold">Steps of 10, and afterChange</h2>
      <i-slider v-model="volume" :step="10" aria-labelledby="sl-volume" data-testid="volume" @after-change="finished = $event" />
      <p class="text-sm text-ink-muted" data-testid="volume-value">Volume: {{ volume }}</p>
      <p class="text-sm text-ink-muted" data-testid="volume-done">Finished at: {{ finished }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="sl-off">
      <h2 id="sl-off" class="text-sm font-semibold">Disabled</h2>
      <i-slider :model-value="70" disabled aria-labelledby="sl-off" data-testid="off" />
    </section>
  </div>
</template>
