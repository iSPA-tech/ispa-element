<script setup lang="ts">
import { ref } from 'vue'

const saved = ref(false)
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="done-states">
      <h2 id="done-states" class="text-sm font-semibold">Idle, loading and done are the same width</h2>
      <div class="flex flex-wrap items-center gap-3" data-testid="states">
        <i-button variant="primary" :done="false" data-state-name="idle">Save changes</i-button>
        <i-button variant="primary" :done="false" loading data-state-name="loading">Save changes</i-button>
        <i-button variant="primary" done data-state-name="done">Save changes</i-button>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="done-variants">
      <h2 id="done-variants" class="text-sm font-semibold">The success tone of each variant</h2>
      <div class="flex flex-wrap items-center gap-3">
        <i-button done>Default</i-button>
        <i-button variant="primary" done>Primary</i-button>
        <i-button variant="dashed" done>Dashed</i-button>
        <i-button variant="ghost" done>Ghost</i-button>
        <i-button variant="link" done>Link</i-button>
        <i-button variant="blue" done>Blue</i-button>
        <i-button variant="primary" done disabled>Disabled</i-button>
      </div>
    </section>

    <section class="space-y-2" aria-labelledby="done-flash">
      <h2 id="done-flash" class="text-sm font-semibold">A flash of confirmation</h2>
      <i-button v-model:done="saved" variant="primary" :done-for="1500" data-testid="flash" @click="saved = true">Save</i-button>
    </section>
  </div>
</template>
