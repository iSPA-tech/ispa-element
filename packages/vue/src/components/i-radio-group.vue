<!--
  What it does: Set of radios or joined button segments that holds the one chosen value.
  How to use it: props modelValue, options, disabled, name, optionType, buttonStyle, size, cols; slots default; events update:modelValue, change.
  Footprint: fluid, height button segments: 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: radio, radio-button.
  Docs: https://element.ispa.tech/components/radio-group
-->
<script setup lang="ts">
import { NATIVE_CONTROL_RESET, ownDisplay } from '../control-size'
import { radioCardRecipe, recipeClasses, rovingKeys } from '@ispa-tech/element-core'
import { computed, provide, ref, useId, type PropType } from 'vue'
import { normalizeOption, RADIO_GROUP, type ChoiceOption, type ChoiceValue } from '../choice-group'
import { useFormField } from '../form-field'
import { useRestoredBoxes } from '../form-restored'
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

const { root: CARD, parts: CARD_PART } = recipeClasses(radioCardRecipe)

const field = useFormField()
const root = ref<HTMLElement | null>(null)
const CARD_ERROR = 'not-has-checked:border-danger not-has-checked:hover:border-danger'
const generated = useId()
const items = computed(() => props.options.map(normalizeOption))
const asButtons = computed(() => props.optionType === 'button')
const asCards = computed(() => props.optionType === 'card')
const columns = computed(() => Math.max(1, Math.floor(props.cols) || 1))
const radioName = computed(() => props.name || `i-radio-${generated}`)
// Only the radios of the cards: `i-radio` and `i-radio-button` look after themselves, and the slot can hold any other control.
useRestoredBoxes((input) => {
  const item = asCards.value && input.type === 'radio' && input.name === radioName.value ? items.value.find((one) => String(one.value) === input.value) : undefined
  return item && item.value === props.modelValue
})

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
  invalid: () => field.invalid() === 'true',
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
    :aria-required="field.required()"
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
          class="i-radio-card"
          :class="[CARD, field.invalid() ? CARD_ERROR : null]"
          data-part="card"
        >
          <input
            :class="[CARD_PART.input, NATIVE_CONTROL_RESET, field.invalid() ? 'not-checked:inset-ring-danger' : null]"
            type="radio"
            :name="radioName"
            :value="item.value"
            :checked="modelValue === item.value"
            :disabled="disabled || item.disabled"
            @change="select(item.value, $event)"
          />
          <span :class="CARD_PART.text">
            <span :class="CARD_PART.label" data-part="label">{{ item.label }}</span>
            <span v-if="item.description" :class="CARD_PART.description" data-part="description">{{ item.description }}</span>
          </span>
          <span v-if="item.extra" :class="CARD_PART.extra" data-part="extra">{{ item.extra }}</span>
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
