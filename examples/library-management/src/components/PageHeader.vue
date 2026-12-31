<!-- The title of a screen with its actions. The library has no page header component. -->
<script setup lang="ts">
defineProps<{ title: string; /** One line under the title. */ note?: string }>()
</script>

<template>
  <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div class="min-w-0">
      <h1 class="text-2xl font-semibold wrap-anywhere">{{ title }}</h1>
      <p v-if="note" class="mt-1 text-sm text-ink-muted">{{ note }}</p>
    </div>
    <div v-if="$slots.default" class="flex shrink-0 flex-wrap gap-2"><slot /></div>
  </div>
</template>
