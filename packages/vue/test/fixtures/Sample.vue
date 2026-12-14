<script setup lang="ts">
const tones = { ok: 'bg-emerald-600 text-white', bad: 'bg-rose-700 ring-2' }
defineProps<{ tone: keyof typeof tones; active: boolean }>()
</script>

<template>
  <div class="flex gap-2 p-4" :class="[tones.ok, active ? 'font-bold' : 'opacity-50']" />
</template>
