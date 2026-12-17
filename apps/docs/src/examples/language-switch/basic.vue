<script setup lang="ts">
const items = [
  { code: 'vi', label: 'Tiếng Việt', href: '#vi', current: true },
  { code: 'en', label: 'English', href: '#en' },
  { code: 'fr', label: 'Français', href: '#fr' },
]
</script>

<template>
  <div class="p-6">
    <i-language-switch :items="items" label="Site language" />
  </div>
</template>
