<script setup lang="ts">
const parts = [
  { label: 'Search', value: 4820 },
  { label: 'Direct', value: 2310 },
  { label: 'Social', value: 1460 },
  { label: 'Email', value: 890 },
]
const total = parts.reduce((sum, p) => sum + p.value, 0)
const share = (value: number) => `${Math.round((value / total) * 100)}%`
</script>

<template>
  <div class="space-y-6 p-6">
    <i-box>
      <h2 class="text-sm font-semibold">Traffic sources</h2>
      <div class="grid items-center gap-4 sm:grid-cols-2">
        <i-chart
          type="donut"
          :series="parts.map((p) => p.value)"
          :options="{ labels: parts.map((p) => p.label), chart: { accessibility: { description: 'Traffic sources as shares of all visits' } } }"
        />
        <!-- The donut has no legend; the page states the same data as text. -->
        <table class="w-full text-sm">
          <caption class="sr-only">Visits by traffic source</caption>
          <thead>
            <tr class="text-left text-ink-muted">
              <th scope="col" class="py-1 font-medium">Source</th>
              <th scope="col" class="py-1 text-right font-medium">Visits</th>
              <th scope="col" class="py-1 text-right font-medium">Share</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="p in parts" :key="p.label">
              <th scope="row" class="py-1.5 text-left font-normal">{{ p.label }}</th>
              <td class="py-1.5 text-right tabular-nums">{{ p.value.toLocaleString('en-US') }}</td>
              <td class="py-1.5 text-right tabular-nums text-ink-muted">{{ share(p.value) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </i-box>
  </div>
</template>
