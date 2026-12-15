<script setup lang="ts">
import { ref } from 'vue'

// Inline SVG pictures keep the example offline and deterministic: the same scene, dull and then bright.
const scene = (sky: string, sun: string, hill: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720"><rect width="1280" height="720" fill="${sky}"/><circle cx="900" cy="200" r="90" fill="${sun}"/><path d="M0 720V470C260 380 480 520 720 440s360-80 560-10v290z" fill="${hill}"/></svg>`)}`
const before = { src: scene('#9ca3af', '#d1d5db', '#6b7280'), alt: 'The valley on a grey day' }
const after = { src: scene('#38bdf8', '#fde047', '#16a34a'), alt: 'The same valley in the sun' }
const position = ref(50)
</script>

<template>
  <div class="grid max-w-2xl gap-3 p-6">
    <i-compare-slider v-model="position" :before="before" :after="after" ratio="16/9" />
    <p class="m-0 text-sm text-ink-muted" data-testid="position">Divider at {{ position }}%</p>
  </div>
</template>
