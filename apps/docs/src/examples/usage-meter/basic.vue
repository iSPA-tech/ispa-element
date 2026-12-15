<script setup lang="ts">
const storage = [
  { label: 'Photos', value: 18 },
  { label: 'Documents', value: 9, color: 'info' as const },
  { label: 'Backups', value: 6, color: 'neutral' as const },
]
const nearly = [
  { label: 'Photos', value: 31 },
  { label: 'Documents', value: 9 },
]
const full = [
  { label: 'Photos', value: 38 },
  { label: 'Documents', value: 15 },
]
const emails = [{ label: 'Sent', value: 12480 }]
</script>

<template>
  <div class="grid max-w-xl gap-8 p-6">
    <i-usage-meter :segments="storage" :max="50" unit="GB" label="Storage" locale="en" data-testid="normal" />
    <i-usage-meter :segments="nearly" :max="50" unit="GB" label="Storage" locale="en" data-testid="warning" />
    <i-usage-meter :segments="full" :max="50" unit="GB" label="Storage" locale="en" data-testid="danger" />
    <i-usage-meter :segments="emails" :max="20000" label="Emails this month" locale="en" :warn-at="0.5" data-testid="emails" />
  </div>
</template>
