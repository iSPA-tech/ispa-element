<!--
  What it does: One choice of a radio group, drawn as a segment of a joined row of buttons.
  How to use it: props value, disabled; slots default; events change.
  Footprint: fixed, min-width the label plus 30px at base, height 24px xs, 28px sm, 32px base, 36px md, 40px lg, from the group.
  Needs: none.
  Docs: https://element.ispa.tech/components/radio-button
-->
<script setup lang="ts">
import { computed, inject, ref, useAttrs, type PropType } from 'vue'
import { RADIO_GROUP, type ChoiceValue } from '../choice-group'
import { CONTROL_HEIGHT, controlSize, FIELD_TEXT } from '../control-size'
import { useRestoredBoxes } from '../form-restored'

// class and style go to the label; every other attribute goes to the native radio.
defineOptions({ name: 'IRadioButton', inheritAttrs: false })

const props = defineProps({
  /** The value the group takes when this segment is chosen. */
  value: { type: [String, Number, Boolean] as PropType<ChoiceValue | null>, default: null },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

const attrs = useAttrs()
const group = inject(RADIO_GROUP, null)
const input = ref<HTMLInputElement | null>(null)

const isChecked = computed(() => group !== null && group.value() === props.value)
useRestoredBoxes(() => isChecked.value, () => input.value)
const isDisabled = computed(() => props.disabled || (group?.disabled() ?? false))
const size = computed(() => controlSize(group?.size() ?? 'base'))

// Literal class names so the Tailwind scanner finds them.
const PADDING: Record<string, string> = { xs: 'px-2', sm: 'px-2.5', base: 'px-[15px]', md: 'px-4', lg: 'px-4' }
// Forced colours removes the inset ring and the fills: a border draws the segments and the chosen one is filled with system colours.
// `forced-color-adjust: none` keeps the browser from painting a plate behind the text of a filled segment.
const FORCED_CHOSEN = 'forced-colors:forced-color-adjust-none forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]'
const FORCED_CHOSEN_OFF = 'forced-colors:forced-color-adjust-none forced-colors:border-[GrayText] forced-colors:bg-[GrayText] forced-colors:text-[Canvas]'
const tone = computed(() => {
  if (isDisabled.value)
    return isChecked.value ? `bg-surface-sunken text-ink-muted inset-ring-border-strong ${FORCED_CHOSEN_OFF}` : 'bg-surface-sunken text-ink-faint inset-ring-border-strong forced-colors:border-[GrayText] forced-colors:text-[GrayText]'
  if (!isChecked.value) return `bg-surface text-ink ${group?.invalid() ? 'inset-ring-danger' : 'inset-ring-border-strong'} hover:text-primary-ink`
  // Solid fills the chosen segment; outline (the default) colours its edge and text. The chosen one sits on top,
  // so its edge is whole where the segments overlap by a pixel.
  return `${group?.solid() ? 'z-10 bg-primary text-on-primary inset-ring-primary' : 'z-10 bg-surface text-primary-ink inset-ring-primary-mark'} ${FORCED_CHOSEN}`
})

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
  <label
    class="i-radio-button relative -ml-px inline-flex shrink-0 items-center justify-center whitespace-nowrap inset-ring transition-colors duration-fast ease-standard first:ml-0 first:rounded-l-md last:rounded-r-md has-[:focus-visible]:z-20 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus motion-reduce:transition-none forced-colors:border forced-colors:has-[:focus-visible]:outline-[CanvasText]"
    :class="[CONTROL_HEIGHT[size], FIELD_TEXT[size], PADDING[size], tone, isDisabled ? 'cursor-not-allowed' : 'cursor-pointer', attrs.class]"
    :style="attrs.style as never"
    data-part="button"
    data-focus-ring
  >
    <input
      ref="input"
      class="sr-only"
      v-bind="inputAttrs"
      type="radio"
      :name="group?.name()"
      :value="value ?? undefined"
      :checked="isChecked"
      :disabled="isDisabled"
      :data-radio-value="group ? '' : undefined"
      @change="onChange"
    />
    <slot />
  </label>
</template>
