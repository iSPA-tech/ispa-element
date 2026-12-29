<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <nav class="flex flex-wrap items-center gap-4 border-b border-border bg-surface px-3 py-2 text-sm sm:px-6" aria-label="Main">
    <RouterLink to="/people" class="font-medium underline">People</RouterLink>
    <RouterLink to="/about" class="font-medium underline">About</RouterLink>
    <code class="ml-auto break-all text-ink-muted" data-test="route">{{ $route.fullPath }}</code>
  </nav>
  <RouterView />
</template>
