<!-- The index, and one case at a time by the hash of the address: #/required-number. -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { CASES } from './cases'

const hash = ref(location.hash)
addEventListener('hashchange', () => (hash.value = location.hash))
const chosen = computed(() => CASES.find((one) => `#/${one.id}` === hash.value))
</script>

<template>
  <main class="mx-auto max-w-xl px-4 py-10">
    <template v-if="chosen">
      <a href="#/" class="text-sm text-primary-ink underline underline-offset-2">All cases</a>
      <h1 class="mt-4 mb-6 text-xl font-semibold">{{ chosen.title }}</h1>
      <component :is="chosen.view" :key="chosen.id" />
    </template>
    <template v-else>
      <h1 class="mb-6 text-xl font-semibold">Form validation with iSPA Element for Vue</h1>
      <ol class="list-decimal space-y-2 ps-5 text-sm">
        <li v-for="one in CASES" :key="one.id"><a :href="`#/${one.id}`" class="underline underline-offset-2">{{ one.title }}</a></li>
      </ol>
    </template>
  </main>
</template>
