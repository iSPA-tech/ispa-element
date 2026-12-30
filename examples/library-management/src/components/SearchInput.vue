<!-- Searches while the person types. The address holds the applied text; the field follows Back and Forward. -->
<script setup lang="ts">
import { IInput } from '@ispa-tech/element-vue'
import { onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'

const props = defineProps<{ value: string; label: string; placeholder: string }>()
const emit = defineEmits<{ search: [text: string] }>()

const text = ref(props.value)
let sent = props.value
let timer: ReturnType<typeof setTimeout> | undefined

function send(next: string) {
  clearTimeout(timer)
  if (next === sent) return
  sent = next
  emit('search', next)
}
function type(next: unknown) {
  text.value = String(next ?? '')
  clearTimeout(timer)
  timer = setTimeout(() => send(text.value), 250)
}
// The address changed by something other than this field: Back, Forward or "Clear filters".
watch(() => props.value, (value) => {
  if (value === sent) return
  clearTimeout(timer)
  text.value = sent = value
})
onBeforeUnmount(() => clearTimeout(timer))

const input = useTemplateRef('input')
defineExpose({
  /** Ready for the next search: what is typed or scanned now replaces the old text. */
  focus: () => {
    input.value?.focus()
    input.value?.select()
  },
})
</script>

<template>
  <i-input ref="input" :model-value="text" type="search" allow-clear :aria-label="label" :placeholder="placeholder" @update:model-value="type" @search="send(text)" @blur="send(text)" />
</template>
