<!--
  A date in the one format of the application. The picker reads only the format it shows, such as "31 Dec 2026"; a desk types
  "31/12/2026", so such a text is written out before the picker reads it.
-->
<script setup lang="ts">
import { IDatePicker } from '@ispa-tech/element-vue'
import dayjs, { type Dayjs } from 'dayjs'
import { DAY_FORMAT, dayFromNumbers, formatDay, type Day } from '../domain/dates'

const props = defineProps<{ min?: Day; max?: Day }>()
const model = defineModel<Day>({ required: true })
/** The reason why the typed text is not the value, or an empty text. */
defineEmits<{ problem: [text: string] }>()

function outside(value: Dayjs | Date) {
  const day = dayjs(value).format('YYYY-MM-DD')
  return (props.min !== undefined && day < props.min) || (props.max !== undefined && day > props.max)
}
function writeOut(event: Event) {
  const input = event.target as HTMLInputElement
  const day = dayFromNumbers(input.value)
  if (!day) return
  input.value = formatDay(day)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
</script>

<template>
  <div @change.capture="writeOut" @keydown.enter.capture="writeOut">
    <i-date-picker v-model="model" class="w-full" value-format="YYYY-MM-DD" :format="DAY_FORMAT" :allow-clear="false" :disabled-date="outside" @text-error="$emit('problem', $event)" />
  </div>
</template>
