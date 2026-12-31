<!-- The reader of a loan, leading to the account, with the card number below or beside the name. -->
<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { LoanRow } from '../data/api'

defineProps<{ loan: LoanRow; inline?: boolean }>()
</script>

<template>
  <div :class="inline ? 'flex flex-wrap gap-x-2' : 'lg:min-w-42'">
    <RouterLink :to="`/readers/${loan.readerId}`" class="text-primary-ink wrap-anywhere hover:underline">{{ loan.reader }}</RouterLink>
    <p class="text-sm text-ink-muted">{{ loan.card }}</p>
  </div>
</template>
