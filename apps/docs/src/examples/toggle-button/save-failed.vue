<script setup lang="ts">
import { ref } from 'vue'

const saved = ref(false)
const saving = ref(false)
// The save is refused, so the page puts the button back.
const onChange = () => {
  saving.value = true
  setTimeout(() => {
    saved.value = false
    saving.value = false
  }, 600)
}
</script>

<template>
  <div class="flex max-w-xl flex-wrap items-center gap-3 p-6">
    <i-toggle-button v-model:pressed="saved" :loading="saving" label="Save post" icon="bookmark" @change="onChange" />
    <p class="text-sm text-ink-muted" role="status">{{ saving ? 'Saving...' : saved ? 'Saved' : 'Not saved' }}</p>
  </div>
</template>
