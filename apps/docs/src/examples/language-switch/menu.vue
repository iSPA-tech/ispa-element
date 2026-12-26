<script setup lang="ts">
const items = [
  { code: 'en', label: 'English', href: '#en', current: true },
  { code: 'vi', label: 'Tiếng Việt', href: '#vi' },
  { code: 'fr', label: 'Français', href: '#fr' },
]
</script>

<template>
  <div class="flex min-h-56 justify-end p-6">
    <i-language-switch look="menu" :items="items" />
  </div>
</template>
