<script setup lang="ts">
import { ref } from 'vue'

// Two minutes before now: the gate freezes the clock, so the words are the same on every run.
const savedAt = new Date(Date.now() - 2 * 60_000)
const retried = ref(false)
</script>

<template>
  <div class="grid max-w-md gap-4 p-6">
    <p class="text-xs text-ink-muted">Idle (nothing to see)</p>
    <i-save-status data-testid="idle" />
    <p class="text-xs text-ink-muted">Saving</p>
    <i-save-status state="saving" data-testid="saving" />
    <p class="text-xs text-ink-muted">Saved</p>
    <i-save-status state="saved" :saved-at="savedAt" locale="en" data-testid="saved" />
    <p class="text-xs text-ink-muted">Could not save</p>
    <i-save-status state="error" data-testid="error" @retry="retried = true" />
    <p v-if="retried" class="text-sm text-ink" data-testid="retried">Retrying</p>
  </div>
</template>
