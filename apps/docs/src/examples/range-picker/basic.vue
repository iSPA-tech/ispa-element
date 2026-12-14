<script setup lang="ts">
import dayjs, { type Dayjs } from 'dayjs'
import { ref } from 'vue'

const stay = ref<[Dayjs, Dayjs] | null>([dayjs('2026-12-10'), dayjs('2026-12-14')])
const period = ref<string[] | undefined>(['2026-12-01', '2026-12-31'])
const window = ref<[Dayjs, Dayjs] | null>(null)
const presets = [{ label: 'First week', value: [dayjs('2026-12-01'), dayjs('2026-12-07')] }]
const fmt = (v: Array<Dayjs | null> | null) => (v ? v.map((d) => d?.format('YYYY-MM-DD')).join(' to ') : '')
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="rp-dayjs">
      <h2 id="rp-dayjs" class="text-sm font-semibold">Dayjs values</h2>
      <i-range-picker v-model="stay" aria-label="Start date" data-testid="stay" />
      <p class="text-sm text-ink-muted" data-testid="stay-value">Stay: {{ fmt(stay) }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="rp-string">
      <h2 id="rp-string" class="text-sm font-semibold">Strings with valueFormat, and presets</h2>
      <i-range-picker v-model="period" value-format="YYYY-MM-DD" :presets="presets" aria-label="Period start" data-testid="period" />
      <p class="text-sm text-ink-muted" data-testid="period-value">Period: {{ period?.join(' to ') }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="rp-time">
      <h2 id="rp-time" class="text-sm font-semibold">With a time</h2>
      <i-range-picker v-model="window" show-time format="YYYY-MM-DD HH:mm" aria-label="Window start" class="w-96 max-w-full" data-testid="window" />
      <p class="text-sm text-ink-muted" data-testid="window-value">Window: {{ window ? window.map((d) => d.format('YYYY-MM-DD HH:mm')).join(' to ') : '' }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="rp-states">
      <h2 id="rp-states" class="text-sm font-semibold">States</h2>
      <div class="flex flex-wrap gap-2">
        <i-range-picker :model-value="[dayjs('2026-12-10'), dayjs('2026-12-14')]" disabled aria-label="Disabled range" />
        <i-range-picker status="error" aria-label="Range with an error" />
      </div>
    </section>
  </div>
</template>
