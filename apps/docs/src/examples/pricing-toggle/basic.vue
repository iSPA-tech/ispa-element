<script setup lang="ts">
import { ref } from 'vue'

// Prices are for illustration only.
const plans = [
  { name: 'Basic', hint: 'One workspace', monthly: 12, yearly: 10, features: ['3 projects', '40 basic templates', '7 days of history'] },
  {
    name: 'Pro',
    hint: 'For teams, with unlimited history',
    monthly: 24,
    yearly: 20,
    features: ['Unlimited projects', 'Up to 10 members', 'Unlimited history', 'Priority support'],
    recommended: true,
  },
]
const plan = ref(1)
const cycle = ref('monthly')
</script>

<template>
  <div class="flex justify-center p-4 sm:p-6" data-motion="expressive">
    <i-pricing-toggle v-model:plan="plan" v-model:cycle="cycle" :plans="plans" currency="USD" yearly-note="2 months free">
      <template #action="{ plan: chosen }">
        <i-button variant="primary" size="lg" block data-testid="start">Start with {{ chosen.name }}</i-button>
      </template>
    </i-pricing-toggle>
  </div>
</template>
