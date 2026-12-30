<!-- Ported from Tailwind Plus "Page heading with actions". The library has no page header component. -->
<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="min-w-0">
      <h1 class="text-2xl font-semibold wrap-anywhere">{{ title }}</h1>
      <slot name="meta" />
    </div>
    <div v-if="$slots.default" class="flex flex-wrap gap-2"><slot /></div>
  </div>
</template>
