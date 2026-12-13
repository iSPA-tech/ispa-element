<script setup lang="ts">
import { ref } from 'vue'

const page = ref(1)
const perPage = ref(10)
const small = ref(6)
const log = ref('Nothing yet')
</script>

<template>
  <div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="pagination-basic">
      <h2 id="pagination-basic" class="text-sm font-semibold">Pages, size changer and total</h2>
      <i-pagination
        v-model="page"
        v-model:page-size="perPage"
        :total="500"
        show-size-changer
        :show-total="(total: number, range: [number, number]) => `${range[0]}-${range[1]} of ${total}`"
        @change="(p: number, s: number) => (log = `change ${p} ${s}`)"
      />
      <p class="text-sm text-ink-muted" data-testid="log">{{ log }}</p>
    </section>

    <section class="space-y-2" aria-labelledby="pagination-small">
      <h2 id="pagination-small" class="text-sm font-semibold">Small, fewer items, and simple</h2>
      <i-pagination v-model="small" :total="200" size="xs" show-less-items />
      <i-pagination :model-value="2" :total="50" size="xs" simple />
    </section>
  </div>
</template>
