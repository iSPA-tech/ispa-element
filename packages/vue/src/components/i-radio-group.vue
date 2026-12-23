<!--
  What it does: Set of radios or joined button segments that holds the one chosen value.
  How to use it: props modelValue, options, disabled, name, optionType, buttonStyle, size, cols; slots default; events update:modelValue, change.
  Footprint: fluid, height button segments: 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: radio, radio-button.
  Docs: https://element.ispa.io/components/radio-group
-->
<script setup lang="ts">
import { NATIVE_CONTROL_RESET, ownDisplay } from '../control-size'
import { rovingKeys } from '@ispa-tech/element-core'
import { computed, provide, ref, useId, type PropType } from 'vue'
import { normalizeOption, RADIO_GROUP, type ChoiceOption, type ChoiceValue } from '../choice-group'
import { useFormField } from '../form-field'
import IRadioButton from './i-radio-button.vue'
import IRadio from './i-radio.vue'

defineOptions({ name: 'IRadioGroup', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: [String, Number, Boolean] as PropType<ChoiceValue | null>, default: null },
  /** Values, or `{ label, value, disabled }`. Without options, put `i-radio` or `i-radio-button` elements in the slot. */
  options: { type: Array as PropType<ChoiceOption[]>, default: () => [] },
  disabled: { type: Boolean, default: false },
  /** The name the radios share. One is made up when empty. */
  name: { type: String, default: '' },
  /** How `options` render: `default` (radios), `button` (joined segments) or `card` (a bordered card for each option). */
  optionType: { type: String, default: 'default' },
  /** Button segments: `outline` colours the edge of the chosen one, `solid` fills it. */
  buttonStyle: { type: String, default: 'outline' },
  /** Height of button segments, on the control scale. */
  size: { type: String, default: 'base' },
  /** Cards: columns from 640px up; one column below. */
  cols: { type: Number, default: 1 },
})

const emit = defineEmits(['update:modelValue', 'change'])

const field = useFormField()
const root = ref<HTMLElement | null>(null)
const generated = useId()
const items = computed(() => props.options.map(normalizeOption))
const asButtons = computed(() => props.optionType === 'button')
const asCards = computed(() => props.optionType === 'card')
const columns = computed(() => Math.max(1, Math.floor(props.cols) || 1))
const radioName = computed(() => props.name || `i-radio-${generated}`)

function select(value: ChoiceValue, event: Event) {
  if (value === props.modelValue) return
  emit('update:modelValue', value)
  // The listener gets an event whose target.value is the chosen value, with its type kept.
  emit('change', { target: { value, checked: true }, nativeEvent: event })
  field.onFieldChange()
}

provide(RADIO_GROUP, {
  value: () => props.modelValue,
  select,
  disabled: () => props.disabled,
  name: () => radioName.value,
  size: () => props.size,
  solid: () => props.buttonStyle === 'solid',
})

/**
 * Arrow keys go to the next or previous enabled radio and choose it, wrapping at the ends. Browsers do this for
 * native radios that share a name; doing it here keeps it the same everywhere and for button segments.
 */
function onKeydown(event: KeyboardEvent) {
  const radios = Array.from(root.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [])
  const from = radios.indexOf(event.target as HTMLInputElement)
  if (from < 0 || event.key === 'Home' || event.key === 'End') return
  let index = rovingKeys(event, from, radios.length)
  if (index === null) return
  event.preventDefault()
  const back = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
  // Skip disabled radios; stop after one lap.
  for (let step = 0; step < radios.length && radios[index]!.disabled; step++) index = (index + (back ? -1 : 1) + radios.length) % radios.length
  const target = radios[index]!
  if (target.disabled || target === event.target) return
  target.focus()
  // The radio's own change listener tells the group, as a click would.
  target.click()
}
</script>

<template>
  <div
    ref="root"
    class="i-radio-group"
    :class="asCards ? 'grid grid-cols-1 gap-3 sm:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))]' : ['flex-wrap items-center gap-y-2 [&.flex-col]:items-start', ownDisplay($attrs.class, 'inline-flex')]"
    :style="asCards ? { '--cols': columns } : undefined"
    role="radiogroup"
    :data-option-type="optionType"
    :aria-invalid="field.invalid()"
    v-bind="$attrs"
    :aria-labelledby="field.labelledBy($attrs)"
    :aria-describedby="field.describedBy($attrs['aria-describedby'])"
    @focusout="field.onFocusout"
    @keydown="onKeydown"
  >
    <slot>
      <template v-if="asCards">
        <!-- The whole card is the label, so a click anywhere chooses; the radio stays native for the keyboard and forms. -->
        <label
          v-for="item in items"
          :key="String(item.value)"
          class="i-radio-card flex items-start gap-3 rounded-lg border border-border-strong bg-surface p-4 text-sm text-ink transition-[box-shadow,border-color] duration-fast ease-standard has-checked:border-primary has-checked:ring-2 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-disabled:bg-surface-sunken has-disabled:text-ink-faint motion-reduce:transition-none"
          :class="disabled || item.disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:border-primary'"
          data-part="card"
        >
          <input
            class="mt-0.5 size-4 shrink-0 cursor-[inherit] appearance-none rounded-full bg-surface inset-ring inset-ring-border-strong transition-[box-shadow] duration-fast ease-standard checked:inset-ring-[5px] checked:inset-ring-primary disabled:bg-surface-sunken disabled:checked:inset-ring-border-strong motion-reduce:transition-none"
            :class="NATIVE_CONTROL_RESET"
            type="radio"
            :name="radioName"
            :value="item.value"
            :checked="modelValue === item.value"
            :disabled="disabled || item.disabled"
            @change="select(item.value, $event)"
          />
          <span class="flex min-w-0 flex-1 flex-col gap-1">
            <span class="font-semibold break-words" data-part="label">{{ item.label }}</span>
            <span v-if="item.description" class="break-words text-ink-muted" data-part="description">{{ item.description }}</span>
          </span>
          <span v-if="item.extra" class="shrink-0 ps-2 font-semibold" data-part="extra">{{ item.extra }}</span>
        </label>
      </template>
      <template v-else-if="asButtons">
        <IRadioButton v-for="item in items" :key="String(item.value)" :value="item.value" :disabled="item.disabled">{{ item.label }}</IRadioButton>
      </template>
      <template v-else>
        <IRadio v-for="item in items" :key="String(item.value)" :value="item.value" :disabled="item.disabled">{{ item.label }}</IRadio>
      </template>
    </slot>
  </div>
</template>
