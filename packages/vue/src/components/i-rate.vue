<!--
  What it does: Row of stars that shows a score, or lets a person give one, in whole or half steps.
  How to use it: props modelValue, count, allowHalf, allowClear, disabled; slots none; events update:modelValue, change, hoverChange.
  Footprint: fixed, min-width count x 1em plus 8px between stars, height 1em.
  Needs: none.
  Docs: https://element.ispa.io/components/rate
-->
<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue'
import { useIspaConfig } from '../config'
import { useFormField } from '../form-field'

// Page attributes are bound by hand, so an `aria-describedby` of the page and the message of the form item are joined.
defineOptions({ name: 'IRate', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  count: { type: Number, default: 5 },
  allowHalf: { type: Boolean, default: false },
  allowClear: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'change', 'hoverChange'])

const attrs = useAttrs()
const field = useFormField()
const isDisabled = computed(() => props.disabled || field.disabled())
const config = useIspaConfig()
// The pointer previews the score under it; leaving puts the real score back.
const hover = ref<number | undefined>(undefined)
const shown = computed(() => hover.value ?? props.modelValue)
const step = computed(() => (props.allowHalf ? 0.5 : 1))
const stars = computed(() => Array.from({ length: Math.max(0, props.count) }, (_, i) => i + 1))
const fill = (n: number) => (shown.value >= n ? 'full' : props.allowHalf && shown.value >= n - 0.5 ? 'half' : 'none')
const label = computed(() => config.t('ispa.rate.value', '{value} of {count} stars').replace('{value}', String(props.modelValue)).replace('{count}', String(props.count)))

function set(value: number) {
  const next = props.allowClear && value === props.modelValue ? 0 : value
  hover.value = undefined
  emit('update:modelValue', next)
  emit('change', next)
  field.onFieldChange()
}
function preview(value: number | undefined) {
  if (isDisabled.value || hover.value === value) return
  hover.value = value
  emit('hoverChange', value)
}
function onKeydown(event: KeyboardEvent) {
  const s = step.value
  const v = props.modelValue
  let next: number | null = null
  if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.floor(v / s) * s + s
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.ceil(v / s) * s - s
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = props.count
  if (next === null) return
  event.preventDefault()
  next = Math.min(props.count, Math.max(0, next))
  if (next === v) return
  emit('update:modelValue', next)
  emit('change', next)
  field.onFieldChange()
}
</script>

<template>
  <span
    class="i-rate inline-flex items-center gap-2 rounded-sm leading-none outline-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    :role="isDisabled ? 'img' : 'slider'"
    :tabindex="isDisabled ? undefined : 0"
    :aria-label="isDisabled ? label : undefined"
    :aria-valuemin="isDisabled ? undefined : 0"
    :aria-valuemax="isDisabled ? undefined : count"
    :aria-valuenow="isDisabled ? undefined : modelValue"
    :aria-valuetext="isDisabled ? undefined : label"
    :aria-invalid="isDisabled ? undefined : field.invalid()"
    v-bind="attrs"
    :aria-labelledby="isDisabled ? (attrs['aria-labelledby'] as string) : field.labelledBy(attrs)"
    :aria-describedby="field.describedBy(attrs['aria-describedby'])"
    @blur="field.onFieldBlur()"
    @keydown="isDisabled ? undefined : onKeydown($event)"
    @mouseleave="preview(undefined)"
  >
    <span
      v-for="n in stars"
      :key="n"
      class="relative inline-block size-[1em] text-border-strong"
      :class="isDisabled ? null : 'cursor-pointer expressive:transition-transform expressive:duration-fast expressive:hover:scale-110'"
      :data-star="n"
      :data-fill="fill(n)"
      @mouseenter="allowHalf ? undefined : preview(n)"
      @click="isDisabled || allowHalf ? undefined : set(n)"
    >
      <svg class="absolute inset-0 size-[1em]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 1.5l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.9 4.7 17.9l1.2-6L1.4 7.8l6-.7z" /></svg>
      <span class="absolute inset-y-0 left-0 overflow-hidden text-amber-400" :class="fill(n) === 'full' ? 'w-full' : fill(n) === 'half' ? 'w-1/2' : 'w-0'" aria-hidden="true">
        <svg class="size-[1em] max-w-none" viewBox="0 0 20 20" fill="currentColor"><path d="M10 1.5l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.9 4.7 17.9l1.2-6L1.4 7.8l6-.7z" /></svg>
      </span>
      <template v-if="allowHalf && !isDisabled">
        <span class="absolute inset-y-0 left-0 w-1/2" data-half @mouseenter="preview(n - 0.5)" @click.stop="set(n - 0.5)" />
        <span class="absolute inset-y-0 right-0 w-1/2" data-full @mouseenter="preview(n)" @click.stop="set(n)" />
      </template>
    </span>
  </span>
</template>
