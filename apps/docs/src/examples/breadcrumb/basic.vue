<script setup lang="ts">
const trail = [
  { label: 'Home', href: '/' },
  { label: 'Training', href: '/training' },
  { label: 'Foundation course', href: '/training/foundation' },
  { label: 'Lesson 1: A long lesson title that must be cut with an ellipsis instead of pushing the page sideways' },
]
</script>

<template>
  <div class="grid max-w-3xl gap-6 p-6">
    <i-breadcrumb :items="trail" />
    <i-breadcrumb :items="trail" separator="slash" />
    <i-breadcrumb :items="trail" json-ld base-url="https://example.com" label="You are here" />
  </div>
</template>
