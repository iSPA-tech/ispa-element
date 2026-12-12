<script setup lang="ts">
import { ref } from 'vue'

const views = ref(12480)
const previousViews = 10400
const revenue = ref(192900000)
const opened = ref(0)

function addDay() {
  views.value += 1860
  revenue.value += 8450000
}
function reset() {
  views.value = 12480
  revenue.value = 192900000
}
</script>

<template>
  <div class="space-y-4 p-6">
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <i-stat-tile label="Page views" :value="views" :previous="previousViews" :spark="[3, 5, 4, 7, 6, 8, 9, 8, 11, 12]" description="Compared with last week" />
      <i-stat-tile label="Revenue" :value="revenue" format="currency" :delta="-3.2" :spark="[9, 8, 8, 6, 7, 5, 6, 4, 5, 3]" :spark-slot="2" />
      <i-stat-tile label="Conversion rate" :value="4.6" format="percent" :delta="0" />
      <i-stat-tile label="Average response time (lower is better)" :value="2.4" :fraction-digits="1" :delta="12" reverse suffix="s" />
      <i-stat-tile label="Email quota" :value="940" suffix="/ 1,000" :meter="94" tone="warning" badge="Top up soon" />
      <i-stat-tile label="Failed payments" :value="7" tone="danger" value-tone="danger" badge="Needs review" />
      <i-stat-tile label="Published posts" :value="318" value-tone="success" tone="success" badge="On track" />
      <i-stat-tile label="Plan" value="Business">
        <template #description>Renews on <strong class="font-medium text-ink-muted">1 March</strong></template>
      </i-stat-tile>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <i-stat-tile label="Opens a panel (button tile)" :value="opened" description="Activate to count" @click="opened += 1" />
      <i-stat-tile label="Goes to the button examples (link tile)" :value="3" to="/?example=button/variants" description="Three examples" />
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <i-button variant="primary" @click="addDay">Add a day of traffic</i-button>
      <i-button @click="reset">Reset</i-button>
    </div>
  </div>
</template>
