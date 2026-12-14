<script setup lang="ts">
import { ref } from 'vue'

const note = ref('Ghi chú cho biên tập viên.')
const grows = ref('Dòng một')
const limited = ref('')
</script>

<template>
  <div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="textarea-rows">
      <h2 id="textarea-rows" class="text-sm font-semibold">Rows</h2>
      <i-textarea v-model="note" :rows="3" aria-label="Note" />
      <i-textarea model-value="One row is as tall as an input" :rows="1" aria-label="One row" data-testid="one-row" />
    </section>

    <section class="space-y-2" aria-labelledby="textarea-auto">
      <h2 id="textarea-auto" class="text-sm font-semibold">Grows with the text, two to five rows</h2>
      <i-textarea v-model="grows" :auto-size="{ minRows: 2, maxRows: 5 }" aria-label="Description" data-testid="grows" />
    </section>

    <section class="space-y-2" aria-labelledby="textarea-count">
      <h2 id="textarea-count" class="text-sm font-semibold">Count and states</h2>
      <i-textarea v-model="limited" show-count :maxlength="200" placeholder="Up to 200 characters" aria-label="Summary" />
      <i-textarea model-value="Too short" status="error" aria-label="With an error" />
      <i-textarea model-value="Cannot edit" disabled aria-label="Disabled" />
    </section>
  </div>
</template>
