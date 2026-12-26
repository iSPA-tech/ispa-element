<script setup lang="ts">
import { ref } from 'vue'

const name = ref('')
const names = [{ value: 'Anna Brown' }, { value: 'Anna Clark' }, { value: 'Ben Carter' }, { value: 'Dana Reed' }]
const domain = ref('ispa')
const domains = ['ispa.io', 'ispa.tech', 'ispa.vn']
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="ac-basic">
      <h2 id="ac-basic" class="text-sm font-semibold">Suggestions while typing; any text is allowed</h2>
      <i-auto-complete v-model="name" :options="names" allow-clear placeholder="Full name" aria-label="Full name" class="w-64" data-testid="name" />
      <p class="text-sm text-ink-muted" data-testid="name-value">Name: {{ name }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="ac-states">
      <h2 id="ac-states" class="text-sm font-semibold">Strings as options, and states</h2>
      <i-auto-complete v-model="domain" :options="domains" aria-label="Domain" class="w-64" />
      <i-auto-complete model-value="Cannot edit" :options="domains" disabled aria-label="Disabled" class="w-64" />
    </section>
  </div>
</template>
