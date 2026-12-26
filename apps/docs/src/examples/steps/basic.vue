<script setup lang="ts">
import { ref } from 'vue'

const step = ref(1)
const items = [{ title: 'Read the feedback' }, { title: 'Check the data' }, { title: 'Verify the sources' }, { title: 'Write and apply' }, { title: 'Close the feedback' }]
const detailed = [
  { title: 'Draft', description: 'Write the text' },
  { title: 'Review', subTitle: '2 days', description: 'A second pair of eyes' },
  { title: 'Publish', description: 'Goes live' },
]
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="st-wide">
      <h2 id="st-wide" class="text-sm font-semibold">Across, when there is room</h2>
      <div class="w-[44rem] max-w-full" data-testid="wide">
        <i-steps :current="step" :items="items" size="small" aria-labelledby="st-wide" />
      </div>
      <div class="flex gap-2">
        <i-button size="sm" data-testid="back" :disabled="step === 0" @click="step--">Back</i-button>
        <i-button size="sm" variant="primary" data-testid="next" :disabled="step === items.length - 1" @click="step++">Next</i-button>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="st-detail">
      <h2 id="st-detail" class="text-sm font-semibold">With sub titles, descriptions and a failed step</h2>
      <div class="w-[44rem] max-w-full" data-testid="detail">
        <i-steps :current="1" status="error" :items="detailed" aria-labelledby="st-detail" />
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="st-narrow">
      <h2 id="st-narrow" class="text-sm font-semibold">Stacked, when the steps are narrow</h2>
      <div class="w-72" data-testid="narrow">
        <i-steps :current="2" :items="detailed" aria-labelledby="st-narrow" />
      </div>
    </section>
  </div>
</template>
