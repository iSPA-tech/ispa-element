<script setup lang="ts">
const rows = [
  { label: 'Page views', value: '12,480', data: [3, 5, 4, 7, 6, 8, 9, 8, 11, 12], slot: 1 },
  { label: 'Orders', value: '318', data: [9, 8, 8, 6, 7, 5, 6, 4, 5, 3], slot: 2 },
  { label: 'Sign-ups', value: '74', data: [1, 1, 2, 2, 4, 3, 5, 6, 6, 8], slot: 3 },
]
</script>

<template>
  <div class="space-y-6 p-6">
    <i-box>
      <h2 class="text-sm font-semibold">Sparks beside their figures</h2>
      <p class="text-sm text-ink-muted">A spark has no axes or tooltip. firstSlot picks its colour.</p>
      <ul class="divide-y divide-border">
        <li v-for="row in rows" :key="row.label" class="grid grid-cols-[minmax(0,1fr)_auto_6rem] items-center gap-3 py-2">
          <span class="text-sm">{{ row.label }}</span>
          <span class="text-sm font-semibold tabular-nums">{{ row.value }}</span>
          <i-chart type="spark" :series="[{ name: row.label, data: row.data }]" :first-slot="row.slot" />
        </li>
      </ul>
    </i-box>
  </div>
</template>
