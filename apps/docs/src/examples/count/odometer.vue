<script setup lang="ts">
import { ref } from 'vue'

const visitors = ref(98765)
const price = ref(1249.5)

function next() {
  visitors.value += 1357
  price.value += 87.25
}
function reset() {
  visitors.value = 98765
  price.value = 1249.5
}
</script>

<template>
  <div class="space-y-4 p-6">
    <p class="text-sm text-ink-muted">
      Each digit slides to its new value. Separators stay still, and a new column appears when the number grows.
    </p>
    <dl class="grid gap-4 sm:grid-cols-2">
      <i-box>
        <dt class="text-sm text-ink-muted">Visitors</dt>
        <dd class="text-3xl font-semibold"><i-count :value="visitors" mode="odometer" /></dd>
      </i-box>
      <i-box>
        <dt class="text-sm text-ink-muted">Average order</dt>
        <dd class="text-3xl font-semibold">
          <i-count
            :value="price"
            mode="odometer"
            duration="slow"
            :format="{ style: 'currency', currency: 'USD' }"
          />
        </dd>
      </i-box>
    </dl>
    <div class="flex flex-wrap items-center gap-2">
      <i-button variant="primary" @click="next">Next reading</i-button>
      <i-button @click="reset">Reset</i-button>
    </div>
  </div>
</template>
