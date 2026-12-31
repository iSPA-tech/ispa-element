<!--
  What it does: Number field with limits, a step, fixed decimals, and a formatter for units or grouping.
  How to use it: props modelValue, min, max, step, precision, formatter, parser, size, placeholder, disabled, readonly, controls, keyboard, look, addonBefore, addonAfter, status; slots addonBefore, addonAfter; events update:modelValue, change, pressEnter, step, focus, blur.
  Footprint: fixed, min-width 90px by default, 144px with look stepper; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: none.
  Docs: https://element.ispa.tech/components/input-number
-->
<script setup lang="ts">
import { inputNumberRecipe, parseNumberText, plainNumber, recipeClasses, settledNumber, stepNumber, toNumberValue, typedNumber, isImeKey } from '@ispa-tech/element-core'
import { computed, ref, useAttrs, useSlots, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { controlSize, fieldWidth, NATIVE_CONTROL_RESET } from '../control-size'
import { useFormField } from '../form-field'
import { useRestored } from '../form-restored'
import { useHeldText } from '../pickers/use-held-text'

// class and style go to the root; every other attribute, listeners included, goes to the input.
defineOptions({ name: 'IInputNumber', inheritAttrs: false })

type Value = number | string | null

const props = defineProps({
  modelValue: { type: [Number, String] as PropType<Value>, default: null },
  min: { type: Number, default: -Infinity },
  max: { type: Number, default: Infinity },
  step: { type: [Number, String] as PropType<number | string>, default: 1 },
  /** Number of decimals kept. Without it, the decimals of `step` bound a stepped value and typed text is kept as typed. */
  precision: { type: Number as PropType<number | null>, default: null },
  /** Text shown for a value while the field does not have the focus, for example with a unit or grouping. */
  formatter: { type: Function as PropType<((value: number | string, info: { userTyping: boolean; input: string }) => string) | null>, default: null },
  /** Turns the shown text back into a number-like string. Needed with a `formatter` that adds characters. */
  parser: { type: Function as PropType<((text: string) => number | string) | null>, default: null },
  size: { type: String, default: 'base' },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  /** The up and down buttons, shown on hover and focus. */
  controls: { type: Boolean, default: true },
  /** Arrow keys step the value. */
  keyboard: { type: Boolean, default: true },
  /** `default` shows the up and down buttons on hover and focus; `stepper` is a row of a minus button, the field and a plus button. */
  look: { type: String as PropType<'default' | 'stepper'>, default: 'default' },
  addonBefore: { type: String, default: '' },
  addonAfter: { type: String, default: '' },
  /** `error` or `warning`. Inside a form item, the item's state applies when this is empty. */
  status: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'change', 'pressEnter', 'step', 'focus', 'blur'])

const attrs = useAttrs()
const slots = useSlots()
const config = useIspaConfig()
const field = useFormField()

const input = ref<HTMLInputElement | null>(null)
const focused = ref(false)

const limits = computed(() => ({ min: props.min, max: props.max, precision: props.precision }))
const plain = (n: number) => plainNumber(n, props.precision)
/** What the field shows for a number when it does not have the focus. */
const display = (n: number | null) => {
  if (n === null) return ''
  return props.formatter ? props.formatter(plain(n), { userTyping: false, input: plain(n) }) : plain(n)
}
const parse = (textValue: string) => parseNumberText(textValue, props.parser)

const current = ref<number | null>(toNumberValue(props.modelValue))
const text = ref(display(current.value))
useRestored()

watch(
  () => props.modelValue,
  (value) => {
    const next = toNumberValue(value)
    if (next === current.value) return
    current.value = next
    // While the person types, the text stays when it already says the new value; a reset from the page replaces it.
    if (!focused.value) text.value = display(next)
    else if (parse(text.value) !== next) text.value = next !== null && !(props.formatter && props.parser) ? plain(next) : display(next)
  },
)
watch([() => props.precision, () => props.formatter], () => {
  if (!focused.value) text.value = display(current.value)
})

const size = computed(() => controlSize(props.size))
const state = computed(() => props.status || field.status())
const off = computed(() => props.disabled || field.disabled())
const hasBefore = computed(() => Boolean(slots.addonBefore || props.addonBefore))
const hasAfter = computed(() => Boolean(slots.addonAfter || props.addonAfter))
const stepper = computed(() => props.look === 'stepper')
const classes = computed(() => {
  const sized = fieldWidth(attrs.class, 'w') !== null
  return recipeClasses(inputNumberRecipe, {
    size: size.value,
    tone: off.value ? 'disabled' : state.value,
    look: props.look,
    sized: sized && !stepper.value,
    'sized-stepper': sized && stepper.value,
    'joined-before': hasBefore.value,
    'joined-after': hasAfter.value,
  })
})
const atMin = computed(() => current.value !== null && current.value <= props.min)
const atMax = computed(() => current.value !== null && current.value >= props.max)
const editable = computed(() => !off.value && !props.readonly)
const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style as never }))
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

function set(next: number | null) {
  if (next === current.value) return
  current.value = next
  emit('update:modelValue', next)
  emit('change', next)
  field.onFieldChange()
}

// Typing: the text stays as typed; every text that is a number in range is reported at once.
function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  text.value = value
  const next = typedNumber(value, limits.value, props.parser)
  if (next !== undefined) set(next)
}

/** Leaving the field settles it: clamp, round, and show the formatted value. An unreadable text goes back. */
function settle() {
  const next = settledNumber(text.value, current.value, limits.value, props.parser)
  set(next)
  text.value = focused.value && !props.formatter ? (next === null ? '' : plain(next)) : display(next)
}
// A form that is submitted while the person is still in the field settles it first, so what is sent is what is shown. No text is refused here.
const unread = () => {
  if (!focused.value) return false
  const next = settledNumber(text.value, current.value, limits.value, props.parser)
  return next !== current.value || (props.formatter ? parse(text.value) !== next : text.value !== display(next))
}
useHeldText({
  inputs: () => [input.value],
  problems: () => [''],
  unread,
  // Only the field that has the focus is unread.
  settle: () => unread() && settle(),
  // The text "7." is the 7 already, and a text that is no number stands for none. What the control wrote itself is no typing, also for a value of the
  // page that the limits do not allow.
  keepsTyping: () => text.value !== display(current.value) && (current.value === null || text.value !== plain(current.value)) && (settledNumber(text.value, current.value, limits.value, props.parser) !== current.value || (text.value.trim() !== '' && parse(text.value) === null)),
  cancel: () => (text.value = display(current.value)),
  reset: () => {
    current.value = toNumberValue(props.modelValue)
    text.value = display(current.value)
  },
  hush: () => {},
  texts: () => [text.value],
  off: () => props.disabled,
  report: () => {},
})
function onFocus(event: FocusEvent) {
  focused.value = true
  // Edit the plain number: a formatted text ("1,000 đ") is awkward to type into.
  if (props.formatter && !props.parser) text.value = current.value === null ? '' : plain(current.value)
  emit('focus', event)
}
function onBlur(event: FocusEvent) {
  focused.value = false
  settle()
  emit('blur', event)
  field.onFieldBlur()
}

/** One step up or down. */
function stepBy(direction: 1 | -1, factor = 1) {
  if (!editable.value) return
  const { value: next, offset } = stepNumber(current.value, direction, props.step, factor, limits.value)
  set(next)
  text.value = focused.value && !(props.formatter && props.parser) ? plain(next) : display(next)
  emit('step', next, { offset, type: direction === 1 ? 'up' : 'down' })
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !isImeKey(event)) {
    settle()
    emit('pressEnter', event)
    return
  }
  if (!props.keyboard || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
  event.preventDefault()
  stepBy(event.key === 'ArrowUp' ? 1 : -1, event.shiftKey ? 10 : 1)
}

defineExpose({ focus: () => input.value?.focus(), blur: () => input.value?.blur(), /** The native input element. */ input })
</script>

<template>
  <span
    class="i-input-number group/number"
    :class="[classes.root, rootAttrs.class]"
    :style="rootAttrs.style"
    :data-size="size"
    :data-look="look"
  >
    <span v-if="hasBefore" :class="classes.parts['addon-before']" data-part="addon-before">
      <slot name="addonBefore">{{ addonBefore }}</slot>
    </span>
    <span :class="[classes.parts.field, readonly && !off ? 'bg-surface-sunken' : null]" data-part="field" data-focus-ring>
      <button
        v-if="stepper && controls"
        type="button"
        tabindex="-1"
        :class="classes.parts.decrease"
        :disabled="!editable || atMin"
        :aria-label="config.t('ispa.input-number.decrease', 'Decrease')"
        data-part="down"
        @mousedown.prevent
        @click="stepBy(-1)"
      >
        <svg :class="classes.parts['step-icon']" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 10h12" /></svg>
      </button>
      <input
        :id="field.id()"
        ref="input"
        :class="[NATIVE_CONTROL_RESET, classes.parts.input]"
        v-bind="inputAttrs"
        type="text"
        :inputmode="stepper && precision === 0 ? 'numeric' : 'decimal'"
        autocomplete="off"
        role="spinbutton"
        :aria-valuenow="current ?? undefined"
        :aria-valuemin="Number.isFinite(min) ? min : undefined"
        :aria-valuemax="Number.isFinite(max) ? max : undefined"
        :aria-invalid="state === 'error' ? 'true' : undefined"
        :aria-required="($attrs['aria-required'] as 'true' | 'false' | undefined) ?? field.required()"
        :aria-describedby="field.describedBy(attrs['aria-describedby'])"
        :value="text"
        :placeholder="placeholder || undefined"
        :disabled="off"
        :readonly="readonly"
        @input="onInput"
        @keydown="onKeydown"
        @focus="onFocus"
        @blur="onBlur"
      />
      <button
        v-if="stepper && controls"
        type="button"
        tabindex="-1"
        :class="classes.parts.increase"
        :disabled="!editable || atMax"
        :aria-label="config.t('ispa.input-number.increase', 'Increase')"
        data-part="up"
        @mousedown.prevent
        @click="stepBy(1)"
      >
        <svg :class="classes.parts['step-icon']" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
      </button>
      <!-- The buttons are for the pointer: the keyboard steps with the arrow keys, so they are not tab stops. -->
      <span
        v-if="!stepper && controls && editable"
        :class="classes.parts.controls"
        data-part="controls"
      >
        <button
          v-for="direction in [1, -1] as const"
          :key="direction"
          type="button"
          tabindex="-1"
          :class="[classes.parts.control, direction === -1 ? classes.parts['control-down'] : null]"
          :disabled="direction === 1 ? atMax : atMin"
          :aria-label="direction === 1 ? config.t('ispa.input-number.increase', 'Increase') : config.t('ispa.input-number.decrease', 'Decrease')"
          :data-part="direction === 1 ? 'up' : 'down'"
          @mousedown.prevent
          @click="stepBy(direction)"
        >
          <svg :class="classes.parts['control-icon']" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="direction === 1 ? 'M4 13l6-6 6 6' : 'M4 7l6 6 6-6'" />
          </svg>
        </button>
      </span>
    </span>
    <span v-if="hasAfter" :class="classes.parts['addon-after']" data-part="addon-after">
      <slot name="addonAfter">{{ addonAfter }}</slot>
    </span>
  </span>
</template>
