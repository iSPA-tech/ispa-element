<script setup lang="ts">
import { ref } from 'vue'

const open = ref<string[]>(['a'])
const one = ref<string | undefined>('x')
</script>

<template>
  <div class="space-y-8 p-6">
    <section class="space-y-2" aria-labelledby="collapse-multi">
      <h2 id="collapse-multi" class="text-sm font-semibold">Several open</h2>
      <i-collapse v-model="open">
        <i-collapse-panel key="a" header="Shipping"><p class="text-sm">Ships in two days.</p></i-collapse-panel>
        <i-collapse-panel key="b">
          <template #header>Billing</template>
          <template #extra><span class="text-xs text-ink-muted">3 invoices</span></template>
          <p class="text-sm">Invoices are monthly.</p>
        </i-collapse-panel>
        <i-collapse-panel key="c" header="Returns"><p class="text-sm">Thirty days to return.</p></i-collapse-panel>
      </i-collapse>
      <p class="text-sm text-ink-muted" data-testid="open">Open: {{ open.join(',') || 'none' }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="collapse-accordion">
      <h2 id="collapse-accordion" class="text-sm font-semibold">Accordion, ghost</h2>
      <i-collapse v-model="one" accordion ghost>
        <i-collapse-panel key="x" header="First"><p class="text-sm">First body.</p></i-collapse-panel>
        <i-collapse-panel key="y" header="Second"><p class="text-sm">Second body.</p></i-collapse-panel>
      </i-collapse>
      <p class="text-sm text-ink-muted" data-testid="one">Open: {{ one ?? 'none' }}</p>
    </section>
  </div>
</template>
