<!-- Renew and return of one open loan. Both ask first; a refusal or a failure is told and nothing changes. -->
<script setup lang="ts">
import { IButton, IPopconfirm, message } from '@ispa-tech/element-vue'
import { ref } from 'vue'
import { api } from '../api'
import type { LoanRow } from '../data/api'
import { addDays, formatDay } from '../domain/dates'
import { LOAN_DAYS } from '../domain/rules'

const props = defineProps<{ loan: LoanRow }>()
const emit = defineEmits<{ changed: [] }>()
const busy = ref<'' | 'renew' | 'return'>('')

async function run(kind: 'renew' | 'return') {
  if (busy.value) return
  busy.value = kind
  try {
    if (kind === 'renew') {
      const next = await api.renew(props.loan.id, props.loan.due)
      message.success(`Renewed until ${formatDay(next.due)}`)
    } else {
      await api.returnLoan(props.loan.id)
      message.success(`“${props.loan.title}” is back`)
    }
    emit('changed')
  } catch (error) {
    message.error((error as Error).message)
    // The row may be out of date: that can be why it was refused.
    emit('changed')
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 md:justify-end lg:flex-nowrap">
    <i-popconfirm v-if="!loan.renewRefusal" :title="`Renew until ${formatDay(addDays(loan.due, LOAN_DAYS))}?`" ok-text="Renew" placement="top" @confirm="run('renew')">
      <i-button size="sm" :loading="busy === 'renew'" :aria-label="`Renew ${loan.title} for ${loan.reader}`">Renew</i-button>
    </i-popconfirm>
    <span v-else-if="!loan.overdueDays" class="text-xs text-ink-muted">{{ loan.renewRefusal }}</span>
    <i-popconfirm :title="`Take back from ${loan.reader}?`" :description="loan.title" ok-text="Return book" placement="top" @confirm="run('return')">
      <i-button size="sm" variant="primary" :loading="busy === 'return'" :aria-label="`Return ${loan.title} from ${loan.reader}`">Return</i-button>
    </i-popconfirm>
  </div>
</template>
