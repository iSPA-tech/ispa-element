<script setup lang="ts">
import { computed, ref } from 'vue'

const agree = ref(false)
const days = ref<string[]>(['mon', 'wed'])
const dayOptions = [
  { label: 'Monday', value: 'mon' },
  { label: 'Tuesday', value: 'tue' },
  { label: 'Wednesday', value: 'wed' },
  { label: 'Sunday', value: 'sun', disabled: true },
]
const enabled = dayOptions.filter((day) => !day.disabled).map((day) => day.value)
const all = computed(() => enabled.every((day) => days.value.includes(day)))
const some = computed(() => days.value.length > 0 && !all.value)
const toggleAll = (event: Event) => (days.value = (event.target as HTMLInputElement).checked ? [...enabled] : [])
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="checkbox-single">
      <h2 id="checkbox-single" class="text-sm font-semibold">One box</h2>
      <i-checkbox v-model="agree" data-testid="agree">I agree to the terms</i-checkbox>
      <p class="text-sm text-ink-muted" data-testid="agree-state">Agreed: {{ agree }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="checkbox-group">
      <h2 id="checkbox-group" class="text-sm font-semibold">A group with select all</h2>
      <i-checkbox :model-value="all" :indeterminate="some" data-testid="all" @change="toggleAll">Every day</i-checkbox>
      <div>
        <i-checkbox-group v-model="days" :options="dayOptions" aria-labelledby="checkbox-group" />
      </div>
      <p class="text-sm text-ink-muted" data-testid="days">Days: {{ days.join(', ') }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="checkbox-states">
      <h2 id="checkbox-states" class="text-sm font-semibold">States</h2>
      <div class="flex flex-wrap gap-4">
        <i-checkbox :model-value="true" disabled>Checked, disabled</i-checkbox>
        <i-checkbox :model-value="false" disabled>Disabled</i-checkbox>
        <i-checkbox :model-value="false" aria-label="No visible label" />
      </div>
    </section>
  </div>
</template>
