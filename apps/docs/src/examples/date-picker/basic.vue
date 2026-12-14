<script setup lang="ts">
import dayjs, { type Dayjs } from 'dayjs'
import { ref } from 'vue'

const due = ref<Dayjs | null>(dayjs('2026-12-14'))
const birthday = ref<string | undefined>('14/12/2026')
const workday = ref<Dayjs | null>(dayjs('2026-12-15'))
const meeting = ref<Dayjs | null>(dayjs('2026-12-14 08:30:00'))
const month = ref<string | null>(null)
const quarter = ref<string | null>(null)
const year = ref<string | null>(null)
const preset = ref<Dayjs | null>(null)
const presets = [
  { label: 'Christmas', value: dayjs('2026-12-25') },
  { label: 'New Year', value: dayjs('2027-01-01') },
]
// Weekends and the days before the 10th are not available.
const disabledDate = (current: Dayjs) => current.day() === 0 || current.day() === 6 || current.isBefore(dayjs('2026-12-10'), 'day')
const sizes = ['xs', 'sm', 'base', 'md', 'lg'] as const
const fmt = (d: Dayjs | null) => (d ? d.format('YYYY-MM-DD') : '')
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="dp-dayjs">
      <h2 id="dp-dayjs" class="text-sm font-semibold">A dayjs value</h2>
      <i-date-picker v-model="due" aria-label="Due date" data-testid="due" />
      <p class="text-sm text-ink-muted" data-testid="due-value">Due: {{ fmt(due) }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-string">
      <h2 id="dp-string" class="text-sm font-semibold">A string with valueFormat</h2>
      <i-date-picker v-model="birthday" value-format="DD/MM/YYYY" format="DD/MM/YYYY" placeholder="dd/mm/yyyy" aria-label="Birthday" data-testid="birthday" />
      <p class="text-sm text-ink-muted" data-testid="birthday-value">Birthday: {{ birthday }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-disabled">
      <h2 id="dp-disabled" class="text-sm font-semibold">Weekends and early days are disabled</h2>
      <i-date-picker v-model="workday" :disabled-date="disabledDate" aria-label="Working day" data-testid="workday" />
      <p class="text-sm text-ink-muted" data-testid="workday-value">Working day: {{ fmt(workday) }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-time">
      <h2 id="dp-time" class="text-sm font-semibold">With a time, and presets</h2>
      <i-date-picker v-model="meeting" show-time aria-label="Meeting" class="w-64" data-testid="meeting" />
      <p class="text-sm text-ink-muted" data-testid="meeting-value">Meeting: {{ meeting ? meeting.format('YYYY-MM-DD HH:mm') : '' }}</p>
      <i-date-picker v-model="preset" :presets="presets" placeholder="Pick a holiday" aria-label="Holiday" data-testid="holiday" />
      <p class="text-sm text-ink-muted" data-testid="holiday-value">Holiday: {{ fmt(preset) }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-picker">
      <h2 id="dp-picker" class="text-sm font-semibold">Month, quarter and year</h2>
      <div class="flex flex-wrap gap-2">
        <i-date-picker v-model="month" picker="month" value-format="YYYY-MM" placeholder="Month" aria-label="Month" class="w-40" data-testid="month" />
        <i-date-picker v-model="quarter" picker="quarter" value-format="YYYY-[Q]Q" placeholder="Quarter" aria-label="Quarter" class="w-40" data-testid="quarter" />
        <i-date-picker v-model="year" picker="year" value-format="YYYY" placeholder="Year" aria-label="Year" class="w-40" data-testid="year" />
      </div>
      <p class="text-sm text-ink-muted" data-testid="month-value">Month: {{ month }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-states">
      <h2 id="dp-states" class="text-sm font-semibold">States</h2>
      <div class="flex flex-wrap gap-2">
        <i-date-picker :model-value="dayjs('2026-12-14')" disabled aria-label="Disabled" class="w-40" />
        <i-date-picker status="error" placeholder="With an error" aria-label="With an error" class="w-40" />
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="dp-sizes">
      <h2 id="dp-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
      <div v-for="size in sizes" :key="size" class="flex items-center gap-2" :data-row="size">
        <i-date-picker :size="size" :aria-label="`Date ${size}`" class="w-40" />
        <i-input :model-value="size" :size="size" :aria-label="`Input ${size}`" class="w-28" />
        <i-button :size="size">Save</i-button>
      </div>
    </section>
  </div>
</template>
