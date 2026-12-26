<script setup lang="ts">
import { ref } from 'vue'

const sections = ref([
  { id: 'mass', label: 'Mass times' },
  { id: 'feasts', label: 'Christmas services' },
  { id: 'contact', label: 'Contact' },
  { id: 'map', label: 'Map and directions' },
])
</script>

<template>
  <div class="max-w-md p-6">
    <h2 class="text-lg font-semibold text-ink">Sections of the parish page</h2>
    <i-sortable-list v-model="sections" class="mt-3" />
    <p class="mt-3 text-sm text-ink-muted" data-part="order">Order: {{ sections.map((s) => s.id).join(', ') }}</p>
  </div>
</template>
