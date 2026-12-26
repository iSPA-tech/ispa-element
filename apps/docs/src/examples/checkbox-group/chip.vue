<script setup lang="ts">
import { ref } from 'vue'

const topics = ['News', 'Tips', 'Offers', 'Events', 'Jobs']
const chosen = ref(['Tips'])
const pair = ref(['News'])
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="chip-topics">
      <h2 id="chip-topics" class="text-sm font-semibold">Chips</h2>
      <i-checkbox-group v-model="chosen" look="chip" :options="topics" aria-labelledby="chip-topics" />
      <p class="text-sm text-ink-muted" data-testid="chosen">Chosen: {{ chosen.length }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="chip-max">
      <h2 id="chip-max" class="text-sm font-semibold">Chips, at most two</h2>
      <i-checkbox-group v-model="pair" look="chip" :max="2" :options="topics" aria-labelledby="chip-max" />
    </section>
  </div>
</template>
