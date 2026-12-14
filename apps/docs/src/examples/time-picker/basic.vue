<script setup lang="ts">
import dayjs, { type Dayjs } from 'dayjs'
import { ref } from 'vue'

const opens = ref<string | undefined>('08:30')
const clock = ref<Dayjs | null>(dayjs('2026-12-14 15:00:00'))
const sizes = ['xs', 'sm', 'base', 'md', 'lg'] as const
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="tp-string">
      <h2 id="tp-string" class="text-sm font-semibold">A string with valueFormat</h2>
      <i-time-picker v-model="opens" format="HH:mm" value-format="HH:mm" aria-label="Opens at" data-testid="opens" />
      <p class="text-sm text-ink-muted" data-testid="opens-value">Opens: {{ opens }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="tp-12">
      <h2 id="tp-12" class="text-sm font-semibold">A 12 hour clock, in 15 minute steps</h2>
      <i-time-picker v-model="clock" use12-hours format="h:mm A" :minute-step="15" aria-label="Clock" data-testid="clock" />
      <p class="text-sm text-ink-muted" data-testid="clock-value">Clock: {{ clock ? clock.format('HH:mm') : '' }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="tp-states">
      <h2 id="tp-states" class="text-sm font-semibold">States</h2>
      <div class="flex flex-wrap gap-2">
        <i-time-picker model-value="08:30:00" value-format="HH:mm:ss" disabled aria-label="Disabled" class="w-32" />
        <i-time-picker status="error" aria-label="With an error" class="w-32" />
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="tp-sizes">
      <h2 id="tp-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
      <div v-for="size in sizes" :key="size" class="flex items-center gap-2" :data-row="size">
        <i-time-picker :size="size" :aria-label="`Time ${size}`" class="w-32" />
        <i-input :model-value="size" :size="size" :aria-label="`Input ${size}`" class="w-28" />
        <i-button :size="size">Save</i-button>
      </div>
    </section>
  </div>
</template>
