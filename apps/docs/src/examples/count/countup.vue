<script setup lang="ts">
import { ref } from 'vue'

const orders = ref<number | null>(1280)
const revenue = ref(48500000)
const rate = ref(0.124)

function addSales() {
  orders.value = (orders.value ?? 0) + 345
  revenue.value += 12750000
  rate.value = Math.min(1, rate.value + 0.031)
}
function reset() {
  orders.value = 1280
  revenue.value = 48500000
  rate.value = 0.124
}
</script>

<template>
  <div class="space-y-4 p-6">
    <p class="text-sm text-ink-muted">
      The number counts to a new value when it changes. It does not count on first render.
    </p>
    <dl class="grid gap-4 sm:grid-cols-3">
      <i-box>
        <dt class="text-sm text-ink-muted">Orders</dt>
        <dd class="text-2xl font-semibold tabular-nums"><i-count :value="orders" /></dd>
      </i-box>
      <i-box>
        <dt class="text-sm text-ink-muted">Revenue</dt>
        <dd class="text-2xl font-semibold tabular-nums">
          <i-count :value="revenue" :format="{ style: 'currency', currency: 'VND' }" duration="slower" />
        </dd>
      </i-box>
      <i-box>
        <dt class="text-sm text-ink-muted">Conversion</dt>
        <dd class="text-2xl font-semibold tabular-nums">
          <i-count :value="rate" :format="{ style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }" />
        </dd>
      </i-box>
    </dl>
    <div class="flex flex-wrap items-center gap-2">
      <i-button variant="primary" @click="addSales">Add sales</i-button>
      <i-button @click="reset">Reset</i-button>
      <i-button variant="ghost" @click="orders = null">Clear orders</i-button>
    </div>
  </div>
</template>
