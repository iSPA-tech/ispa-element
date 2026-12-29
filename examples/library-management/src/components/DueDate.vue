<!-- The due date of an open loan, with the warning when it is late or due today. -->
<script setup lang="ts">
import { ITag } from '@ispa-tech/element-vue'
import type { LoanRow } from '../data/api'
import { formatDay, today } from '../domain/dates'

defineProps<{ loan: LoanRow; labelled?: boolean }>()
</script>

<template>
  <span class="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
    <span class="whitespace-nowrap">{{ labelled ? 'Due ' : '' }}{{ formatDay(loan.due) }}</span>
    <i-tag v-if="loan.overdueDays" color="error">{{ loan.overdueDays }} {{ loan.overdueDays === 1 ? 'day' : 'days' }} late</i-tag>
    <i-tag v-else-if="!loan.returned && loan.due === today()" color="warning">Due today</i-tag>
  </span>
</template>
