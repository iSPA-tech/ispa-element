<script setup lang="ts">
const items = [
  { code: 'en', label: 'English', href: '#en', current: true },
  { code: 'vi', label: 'Tiếng Việt', href: '#vi' },
  { code: 'fr', label: 'Français', href: '#fr' },
]
</script>

<template>
  <div class="p-6">
    <i-language-switch :items="items" label="Site language" />
  </div>
</template>
