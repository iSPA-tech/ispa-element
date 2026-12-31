<!-- The title of a book, leading to its page. A deleted book has none. -->
<script setup lang="ts">
import { RouterLink } from 'vue-router'

defineProps<{ id: string; title: string; removed?: boolean }>()
</script>

<template>
  <span v-if="removed" class="font-medium text-ink-muted">{{ title }}</span>
  <RouterLink v-else :to="`/books/${id}`" class="font-medium text-primary-ink wrap-anywhere hover:underline">{{ title }}</RouterLink>
</template>
