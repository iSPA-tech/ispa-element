<!--
  What it does: Handle on a rail that chooses a number between a minimum and a maximum, by pointer or keyboard.
  How to use it: props modelValue, min, max, step, disabled; slots none; events update:modelValue, change, afterChange.
  Footprint: fluid, height 16px.
  Needs: none.
  Docs: https://element.ispa.io/components/slider
-->
<script setup lang="ts">
import { ratioOf, sliderKey, valueAtRatio } from '@ispa-tech/element-core'
import { computed, ref, useAttrs } from 'vue'
import { useFormField } from '../form-field'

// class and style go to the root; every other attribute (aria-label, aria-labelledby, data-testid) goes to the handle.
defineOptions({ name: 'ISlider', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  step: { type: Number, default: 1 },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'change', 'afterChange'])

const attrs = useAttrs()
const field = useFormField()
const isDisabled = computed(() => props.disabled || field.disabled())
const root = ref<HTMLElement | null>(null)
const thumb = ref<HTMLElement | null>(null)
const dragging = ref(false)

// A value outside the range shows at the nearest end.
const value = computed(() => Math.min(props.max, Math.max(props.min, props.modelValue)))
const position = computed(() => `${ratioOf(value.value, props.min, props.max) * 100}%`)

function setValue(next: number) {
  if (next === props.modelValue) return false
  emit('update:modelValue', next)
  emit('change', next)
  field.onFieldChange()
  return true
}
function fromPointer(event: PointerEvent) {
  const rect = root.value!.getBoundingClientRect()
  return valueAtRatio(rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0, props.min, props.max, props.step)
}
function onDown(event: PointerEvent) {
  if (isDisabled.value || !root.value || event.button > 0) return
  dragging.value = true
  // The pointer may leave the rail while it drags: the root keeps hearing it.
  root.value.setPointerCapture?.(event.pointerId)
  thumb.value?.focus({ preventScroll: true })
  event.preventDefault()
  setValue(fromPointer(event))
}
function onMove(event: PointerEvent) {
  if (dragging.value) setValue(fromPointer(event))
}
function onUp() {
  if (!dragging.value) return
  dragging.value = false
  emit('afterChange', value.value)
}
function onKeydown(event: KeyboardEvent) {
  if (isDisabled.value || event.altKey || event.ctrlKey || event.metaKey) return
  const next = sliderKey(event.key, value.value, props.min, props.max, props.step)
  if (next === null) return
  event.preventDefault()
  if (setValue(next)) emit('afterChange', next)
}

const rootAttrs = computed(() => ({ class: attrs.class as never, style: attrs.style as never }))
const thumbAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})
</script>

<template>
  <div
    ref="root"
    class="i-slider group/slider relative mx-2 flex h-4 touch-none items-center select-none"
    :class="[isDisabled ? 'cursor-not-allowed' : 'cursor-pointer', rootAttrs.class]"
    :style="rootAttrs.style"
    :data-dragging="dragging ? '' : undefined"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <span class="absolute inset-x-0 h-1 rounded-full bg-border" data-part="rail" />
    <span class="absolute left-0 h-1 w-(--slider-pos) rounded-full" :class="isDisabled ? 'bg-border-strong' : 'bg-primary'" :style="{ '--slider-pos': position }" data-part="track" />
    <span
      ref="thumb"
      v-bind="thumbAttrs"
      :aria-labelledby="field.labelledBy(attrs)"
      :aria-describedby="field.describedBy(attrs['aria-describedby'])"
      :aria-invalid="field.invalid()"
      role="slider"
      class="absolute left-(--slider-pos) size-4 -translate-x-1/2 rounded-full bg-surface inset-ring-2 outline-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus expressive:transition-transform expressive:duration-fast expressive:group-data-dragging/slider:scale-110"
      :class="isDisabled ? 'inset-ring-border-strong' : 'inset-ring-primary'"
      :style="{ '--slider-pos': position }"
      :tabindex="isDisabled ? undefined : 0"
      :aria-valuemin="min"
      :aria-valuemax="max"
      :aria-valuenow="value"
      aria-orientation="horizontal"
      :aria-disabled="isDisabled ? 'true' : undefined"
      data-part="handle"
      @keydown="onKeydown"
      @blur="field.onFieldBlur()"
    >
      <span
        class="pointer-events-none invisible absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-md bg-ink px-2 py-0.5 text-xs whitespace-nowrap text-surface tabular-nums group-hover/slider:visible group-has-focus-visible/slider:visible group-data-dragging/slider:visible"
        :class="isDisabled ? 'hidden' : null"
        aria-hidden="true"
        data-part="tooltip"
      >{{ value }}</span>
    </span>
  </div>
</template>
