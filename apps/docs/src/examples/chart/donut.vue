<script setup lang="ts">
const parts = [
  { label: 'Search', value: 4820 },
  { label: 'Direct', value: 2310 },
  { label: 'Social', value: 1460 },
  { label: 'Email', value: 890 },
]
</script>

<template>
  <div class="space-y-6 p-6">
    <i-box>
      <h2 class="text-sm font-semibold">Traffic sources</h2>
      <!-- The donut draws its own legend with each name and value, so the data is there as text. -->
      <i-chart
        type="donut"
        :series="parts.map((p) => p.value)"
        :options="{ labels: parts.map((p) => p.label), chart: { accessibility: { description: 'Traffic sources as shares of all visits' } } }"
      />
    </i-box>
  </div>
</template>
