<script setup lang="ts">
const value = 'a'.repeat(4000)
</script>

<template>
  <div class="p-6">
    <i-qr-code :value="value" label="Too long" download />
  </div>
</template>
