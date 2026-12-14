<script setup lang="ts">
import { ref } from 'vue'

const tags = ref(['Draft', 'Needs review', 'Scheduled'])
const palette = ['magenta', 'red', 'volcano', 'orange', 'gold', 'lime', 'green', 'cyan', 'blue', 'geekblue', 'purple', 'pink']
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="tag-states">
      <h2 id="tag-states" class="text-sm font-semibold">States</h2>
      <div class="flex flex-wrap gap-y-2">
        <i-tag>Default</i-tag>
        <i-tag color="success">Published</i-tag>
        <i-tag color="processing">Sending</i-tag>
        <i-tag color="warning">Expires soon</i-tag>
        <i-tag color="error">Failed</i-tag>
        <i-tag color="success" :bordered="false">No border</i-tag>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="tag-palette">
      <h2 id="tag-palette" class="text-sm font-semibold">Palette names</h2>
      <div class="flex flex-wrap gap-y-2">
        <i-tag v-for="name in palette" :key="name" :color="name">{{ name }}</i-tag>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="tag-custom">
      <h2 id="tag-custom" class="text-sm font-semibold">Custom colours</h2>
      <p class="text-sm text-ink-muted">The text is black or white, whichever reads better on the fill.</p>
      <div class="flex flex-wrap gap-y-2">
        <i-tag color="#1e3a8a">#1e3a8a</i-tag>
        <i-tag color="#ffd700">#ffd700</i-tag>
        <i-tag color="#22c55e">#22c55e</i-tag>
        <i-tag color="rgb(220, 38, 38)">rgb(220, 38, 38)</i-tag>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="tag-close">
      <h2 id="tag-close" class="text-sm font-semibold">Closable</h2>
      <div class="flex flex-wrap gap-y-2">
        <i-tag v-for="tag in tags" :key="tag" color="blue" closable @close="tags = tags.filter((t) => t !== tag)">{{ tag }}</i-tag>
      </div>
      <p class="text-sm text-ink-muted" data-testid="left">Tags left: {{ tags.length }}</p>
    </section>
  </div>
</template>
