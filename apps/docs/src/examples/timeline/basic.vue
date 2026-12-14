<script setup lang="ts">
const events = [
  { title: 'Order created', time: '2026-12-14 08:30', note: 'Placed from the storefront' },
  { title: 'Payment received', time: '2026-12-14 08:41', note: 'Bank transfer, matched by reference' },
  { title: 'Shipped', time: '2026-12-14 15:02', note: 'Handed to the courier' },
]
const steps = [
  { key: 'draft', status: 'pass' },
  { key: 'review', status: 'fail' },
  { key: 'publish', status: 'skip' },
  { key: 'archive', status: 'other' },
]
const color = (status: string) => ({ pass: 'green', fail: 'red', skip: 'gray' })[status] ?? 'blue'
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="tl-plain">
      <h2 id="tl-plain" class="text-sm font-semibold">Events, in order</h2>
      <i-timeline mode="left" data-testid="plain">
        <i-timeline-item v-for="event in events" :key="event.title">
          <div class="font-medium">{{ event.title }}</div>
          <div class="text-xs text-ink-muted">{{ event.time }}</div>
          <div class="text-xs text-ink-faint">{{ event.note }}</div>
        </i-timeline-item>
      </i-timeline>
    </section>

    <section class="space-y-2" aria-labelledby="tl-color">
      <h2 id="tl-color" class="text-sm font-semibold">Dots coloured by status</h2>
      <i-timeline data-testid="colored">
        <i-timeline-item v-for="step in steps" :key="step.key" :color="color(step.status)">
          <span class="font-medium">{{ step.key }}</span>
          <i-tag :color="color(step.status)" class="ml-2">{{ step.status }}</i-tag>
        </i-timeline-item>
        <i-timeline-item color="#7c3aed">Custom colour</i-timeline-item>
      </i-timeline>
    </section>
  </div>
</template>
