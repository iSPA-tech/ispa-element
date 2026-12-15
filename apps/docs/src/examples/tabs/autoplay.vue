<script setup lang="ts">
import { ref } from 'vue'

// The tabs start only when asked, so the page is still while it is looked at and the demo is under the reader's control.
const started = ref(false)
</script>

<template>
  <div class="space-y-4 p-6">
    <p class="max-w-prose text-sm text-ink-muted">
      With autoplay the tabs move on by themselves. A click or a key press on the tabs ends it; the pause button starts it again. It waits while the pointer or the focus is in the panel, and never runs under reduced motion.
    </p>
    <i-button v-if="!started" @click="started = true">Start the demo</i-button>
    <i-tabs v-else autoplay :interval="1200" aria-label="Plans">
      <i-tab-panel key="overview" tab="Overview"><p class="text-sm">Overview of the plan.</p></i-tab-panel>
      <i-tab-panel key="usage" tab="Usage"><p class="text-sm">Usage this month.</p></i-tab-panel>
      <i-tab-panel key="billing" tab="Billing"><button type="button" class="rounded border border-border px-2 py-1 text-sm">Change card</button></i-tab-panel>
    </i-tabs>
  </div>
</template>
