<!--
  What it does: One choice of a radio group, drawn as a dot with a label.
  How to use it: props value, disabled, checked; slots default; events change.
  Footprint: fixed, min-width 16px dot, plus the label, height 16px dot; the row is one line of text.
  Needs: none.
  Docs: https://element.ispa.io/components/radio
-->
<script setup lang="ts">
import { NATIVE_CONTROL_RESET } from '../control-size'
import { computed, inject, ref, useAttrs, type PropType } from 'vue'
import { RADIO_GROUP, type ChoiceValue } from '../choice-group'

// class and style go to the label; every other attribute goes to the native radio.
defineOptions({ name: 'IRadio', inheritAttrs: false })

const props = defineProps({
  /** The value the group takes when this radio is chosen. */
  value: { type: [String, Number, Boolean] as PropType<ChoiceValue | null>, default: null },
  disabled: { type: Boolean, default: false },
  /** Outside a group: whether the radio is chosen. */
  checked: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

const attrs = useAttrs()
const group = inject(RADIO_GROUP, null)
const input = ref<HTMLInputElement | null>(null)

const isChecked = computed(() => (group ? group.value() === props.value : props.checked))
const isDisabled = computed(() => props.disabled || (group?.disabled() ?? false))

function onChange(event: Event) {
  if (group && props.value !== null) group.select(props.value, event)
  emit('change', event)
}

const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

defineExpose({ focus: () => input.value?.focus(), blur: () => input.value?.blur(), input })
</script>

<template>
  <label class="i-radio inline-flex items-center gap-2 text-sm text-ink" :class="[isDisabled ? 'cursor-not-allowed text-ink-faint' : 'cursor-pointer', group ? 'me-4 last:me-0' : null, attrs.class]" :style="attrs.style as never">
    <!-- The dot is an inset ring that grows: 1px of border when off, 5px of the primary colour around a white centre when on. -->
    <input
      ref="input"
      class="size-4 shrink-0 cursor-[inherit] appearance-none rounded-full bg-surface inset-ring inset-ring-border-strong transition-[box-shadow] duration-fast ease-standard checked:inset-ring-[5px] checked:inset-ring-primary enabled:hover:inset-ring-primary disabled:bg-surface-sunken disabled:checked:inset-ring-border-strong expressive:ease-spring expressive:duration-base motion-reduce:transition-none"
      :class="NATIVE_CONTROL_RESET"
      v-bind="inputAttrs"
      type="radio"
      :name="group?.name()"
      :value="value ?? undefined"
      :checked="isChecked"
      :disabled="isDisabled"
      :data-radio-value="group ? '' : undefined"
      @change="onChange"
    />
    <span v-if="$slots.default" data-part="label"><slot /></span>
  </label>
</template>
