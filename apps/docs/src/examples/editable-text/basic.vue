<script setup lang="ts">
import { ref } from 'vue'

const name = ref('Spring campaign')
const title = ref('')

// A save that takes a moment, and refuses a name that contains "taken".
function save(value: string, done: (error?: string) => void) {
  setTimeout(() => (value.includes('taken') ? done('That name is already taken') : done()), 400)
}
</script>

<template>
  <div class="grid max-w-md gap-8 p-6">
    <div>
      <p class="text-xs font-medium text-ink-muted">Project</p>
      <i-editable-text v-model="name" label="Project name" class="text-lg font-semibold text-ink" @save="save" />
    </div>
    <div>
      <p class="text-xs font-medium text-ink-muted">Title with no save step</p>
      <i-editable-text v-model="title" label="Page title" as="h2" placeholder="Untitled page" class="text-xl font-semibold text-ink" />
    </div>
  </div>
</template>
