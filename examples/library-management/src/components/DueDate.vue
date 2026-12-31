<!-- The due date of a loan, with the warning when it is late or due today. -->
<script setup lang="ts">
import type { LoanRow } from '../data/api'
import { formatDay } from '../domain/dates'
import LoanTag from './LoanTag.vue'

defineProps<{ loan: LoanRow }>()
</script>

<template>
  <span class="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
    <span class="whitespace-nowrap">{{ formatDay(loan.due) }}</span>
    <LoanTag :loan="loan" />
  </span>
</template>
