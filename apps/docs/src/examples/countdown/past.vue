<script setup lang="ts">
const to = Date.now() - 86_400_000
</script>

<template>
  <div class="grid max-w-xl gap-8 p-6">
    <i-countdown :to="to" label="Sale ended" locale="en" />
  </div>
</template>
