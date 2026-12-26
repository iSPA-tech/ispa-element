<script setup lang="ts">
import { ref } from 'vue'

const distribution = { 5: 812, 4: 304, 3: 71, 2: 29, 1: 18 }
const star = ref<number | null>(null)
</script>

<template>
  <div class="grid gap-10 p-6 sm:grid-cols-2">
    <section class="grid content-start gap-3">
      <h3 class="m-0 text-sm font-semibold text-ink">With reviews</h3>
      <i-rating-summary :average="4.6" :count="1234" :distribution="distribution" />
    </section>
    <section class="grid content-start gap-3">
      <h3 class="m-0 text-sm font-semibold text-ink">No reviews yet</h3>
      <i-rating-summary :average="0" :count="0" />
    </section>
    <section class="grid content-start gap-3 sm:col-span-2">
      <h3 class="m-0 text-sm font-semibold text-ink">Filter by star</h3>
      <i-rating-summary v-model="star" :average="4.6" :count="1234" :distribution="distribution" filterable class="max-w-md" />
      <p class="m-0 text-sm text-ink-muted" data-testid="picked">{{ star === null ? 'Showing all reviews' : `Showing ${star}-star reviews` }}</p>
    </section>
  </div>
</template>
