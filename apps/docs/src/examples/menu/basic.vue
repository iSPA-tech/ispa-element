<script setup lang="ts">
import { ref } from 'vue'

const selected = ref(['b'])
const log = ref('Nothing yet')
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="menu-basic">
      <h2 id="menu-basic" class="text-sm font-semibold">Selectable menu</h2>
      <p class="text-sm text-ink-muted">ArrowUp and ArrowDown move, Home and End jump, a typed letter finds an item, Enter and Space choose.</p>
      <i-menu v-model:selected-keys="selected" class="w-56" @click="({ key }: { key: string }) => (log = `Clicked ${key}`)">
        <i-menu-item key="a">Overview</i-menu-item>
        <i-menu-item key="b">Reports</i-menu-item>
        <i-menu-item key="c" disabled>Billing</i-menu-item>
        <i-menu-divider />
        <i-menu-item key="d" danger>Close the account</i-menu-item>
      </i-menu>
      <p class="text-sm text-ink-muted" data-testid="log">{{ log }}</p>
    </section>
  </div>
</template>
