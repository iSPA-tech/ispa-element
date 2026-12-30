<script setup lang="ts">
import { ref } from 'vue'

const city = ref('Paris')
const from = ref('')
const to = ref('')
</script>

<template>
  <div class="max-w-xl p-6">
    <h2 class="mb-4 text-sm font-semibold">Outside a form</h2>
    <i-form-item label="City" label-spacing="tight"><i-input v-model="city" /></i-form-item>
    <i-form-item label="Code" required help="Three letters"><i-input id="own-code" /></i-form-item>
    <i-form-item label="Country"><i-select :options="[{ label: 'France', value: 'fr' }]" disabled /></i-form-item>
    <i-form-item label="Distance">
      <div class="flex gap-2"><i-input v-model="from" aria-label="From" /><i-input v-model="to" aria-label="To" /></div>
    </i-form-item>
  </div>
</template>
