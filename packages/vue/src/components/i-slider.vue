<!--
  What it does: Handle on a rail that chooses a number between a minimum and a maximum, by pointer or keyboard.
  How to use it: props modelValue, min, max, step, disabled; slots none; events update:modelValue, change, afterChange.
  Footprint: fluid, height 16px.
  Needs: none.
  Docs: https://element.ispa.tech/components/slider
-->
<script setup lang="ts">
import { ratioOf, recipeClasses, sliderKey, sliderRecipe, valueAtRatio } from '@ispa-tech/element-core'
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
const classes = computed(() => recipeClasses(sliderRecipe, { state: isDisabled.value ? 'disabled' : 'enabled' }))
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
    class="i-slider group/slider"
    :class="[classes.root, rootAttrs.class]"
    :style="rootAttrs.style"
    :data-dragging="dragging ? '' : undefined"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <span :class="classes.parts.rail" data-part="rail" />
    <span :class="classes.parts.track" :style="{ '--slider-pos': position }" data-part="track" />
    <span
      ref="thumb"
      v-bind="thumbAttrs"
      :aria-labelledby="field.labelledBy(attrs)"
      :aria-describedby="field.describedBy(attrs['aria-describedby'])"
      :aria-invalid="field.invalid()"
      role="slider"
      :class="[classes.parts.handle, field.invalid() ? 'ring-1 ring-danger' : null]"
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
        :class="classes.parts.tooltip"
        aria-hidden="true"
        data-part="tooltip"
      >{{ value }}</span>
    </span>
  </div>
</template>
