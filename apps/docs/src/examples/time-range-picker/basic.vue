<script setup lang="ts">
import dayjs, { type Dayjs } from 'dayjs'
import { ref } from 'vue'

const hours = ref<string[] | undefined>(['08:00', '17:30'])
const shift = ref<Dayjs[] | null>(null)
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="trp-string">
      <h2 id="trp-string" class="text-sm font-semibold">Strings with valueFormat</h2>
      <i-time-range-picker v-model="hours" format="HH:mm" value-format="HH:mm" aria-label="Opens at" data-testid="hours" />
      <p class="text-sm text-ink-muted" data-testid="hours-value">Hours: {{ hours?.join(' to ') }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="trp-dayjs">
      <h2 id="trp-dayjs" class="text-sm font-semibold">Dayjs values, from empty</h2>
      <i-time-range-picker v-model="shift" format="HH:mm" aria-label="Shift starts" data-testid="shift" />
      <p class="text-sm text-ink-muted" data-testid="shift-value">Shift: {{ shift ? shift.map((d) => dayjs(d).format('HH:mm')).join(' to ') : '' }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="trp-states">
      <h2 id="trp-states" class="text-sm font-semibold">States</h2>
      <div class="flex flex-wrap gap-2">
        <i-time-range-picker :model-value="['08:00:00', '17:00:00']" value-format="HH:mm:ss" disabled aria-label="Disabled" />
        <i-time-range-picker status="error" aria-label="With an error" />
      </div>
    </section>
  </div>
</template>
