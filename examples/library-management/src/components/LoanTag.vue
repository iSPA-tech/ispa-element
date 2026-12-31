<!-- The state of a loan in words: late, due today, or back too late. Nothing for a loan that is on time. -->
<script setup lang="ts">
import { ITag } from '@ispa-tech/element-vue'
import type { LoanRow } from '../data/api'
import { today } from '../domain/dates'

defineProps<{ loan: LoanRow }>()
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'} late`
</script>

<template>
  <i-tag v-if="loan.overdueDays" color="error" class="shrink-0">{{ days(loan.overdueDays) }}</i-tag>
  <i-tag v-else-if="loan.daysReturnedLate" class="shrink-0">{{ days(loan.daysReturnedLate) }}</i-tag>
  <i-tag v-else-if="!loan.returned && loan.due === today()" color="warning">Due today</i-tag>
</template>
