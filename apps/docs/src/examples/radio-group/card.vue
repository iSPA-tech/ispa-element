<script setup lang="ts">
import { ref } from 'vue'

const plan = ref('pro')
const plans = [
  { label: 'Starter', value: 'starter', description: 'One website, support by email.', extra: '$9' },
  { label: 'Professional', value: 'pro', description: 'Several websites and a whole team.', extra: '$29' },
  { label: 'Agency', value: 'agency', description: 'Closed to new customers for now.', extra: '$89', disabled: true },
]
</script>

<template>
  <div class="max-w-2xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="card-plans">
      <h2 id="card-plans" class="text-sm font-semibold">Cards in two columns</h2>
      <i-radio-group v-model="plan" option-type="card" :cols="2" :options="plans" aria-labelledby="card-plans" />
      <p class="text-sm text-ink-muted" data-testid="plan">Plan: {{ plan }}</p>
    </section>
  </div>
</template>
