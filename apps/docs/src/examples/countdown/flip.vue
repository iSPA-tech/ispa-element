<script setup lang="ts">
// Three days and a half ahead of now: the gate freezes the clock, so the numbers are the same on every run.
const to = Date.now() + 3 * 86_400_000 + 3.5 * 3_600_000
</script>

<template>
  <div class="grid max-w-xl gap-8 p-6">
    <i-countdown :to="to" look="flip" label="Sale ends" locale="en" />
    <i-countdown :to="to" look="flip" :units="['hours', 'minutes']" label="Doors open" locale="en" :show-date="false" />
  </div>
</template>
