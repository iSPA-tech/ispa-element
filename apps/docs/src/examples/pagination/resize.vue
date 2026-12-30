<script setup lang="ts">
import { reactive } from 'vue'

const lists = reactive([
  { keep: 'item' as const, title: 'Keeps the first item', page: 5, size: 10 },
  { keep: 'page' as const, title: 'Keeps the page', page: 5, size: 10 },
])
</script>

<template>
  <div class="space-y-6 p-6">
    <p class="text-sm text-ink-muted">After a new page size, the first list keeps its first item on screen and the second keeps the number of its page while that page exists.</p>
    <section v-for="list in lists" :key="list.keep" class="space-y-2" :aria-label="list.title" :data-keep="list.keep">
      <h2 class="text-sm font-semibold">{{ list.title }}</h2>
      <i-pagination v-model="list.page" v-model:page-size="list.size" :total="95" :keep-on-resize="list.keep" :aria-label="list.title" />
      <p class="text-sm text-ink-muted" data-testid="log">Page {{ list.page }}, from item {{ (list.page - 1) * list.size + 1 }}</p>
    </section>
  </div>
</template>
