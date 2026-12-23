<!--
  What it does: Number field with limits, a step, fixed decimals, and a formatter for units or grouping.
  How to use it: props modelValue, min, max, step, precision, formatter, parser, size, placeholder, disabled, readonly, controls, keyboard, look, addonBefore, addonAfter, status; slots addonBefore, addonAfter; events update:modelValue, change, pressEnter, step, focus, blur.
  Footprint: fixed, min-width 90px by default, 144px with look stepper; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: none.
  Docs: https://element.ispa.io/components/input-number
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useSlots, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { CONTROL_HEIGHT, controlSize, FIELD_BOX, FIELD_DISABLED, FIELD_PADDING, FIELD_RADIUS, FIELD_TEXT, FIELD_TONE, fieldWidth, NATIVE_CONTROL_RESET } from '../control-size'
import { useFormField } from '../form-field'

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

const decimals = (n: number | string) => {
  const text = String(n)
  if (/e-/i.test(text)) return Number(text.split(/e-/i)[1]) + (text.split(/e-/i)[0]!.split('.')[1]?.length ?? 0)
  return text.split('.')[1]?.length ?? 0
}
const toNumber = (value: Value | undefined): number | null => {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : null
}
const clamp = (n: number) => Math.min(props.max, Math.max(props.min, n))
/** Move the decimal point through the text of the number, which may already have an exponent (1e-7). */
const shift = (n: number, by: number) => {
  const [digits, exponent = '0'] = String(n).split('e')
  return Number(`${digits}e${Number(exponent) + by}`)
}
/** Round to `precision`, without the binary noise of 0.1 + 0.2. */
const round = (n: number, places: number) => shift(Math.round(shift(n, places)), -places)
const fix = (n: number) => (props.precision === null ? n : round(n, props.precision))

/** The text of a number: fixed decimals with `precision`, otherwise the shortest form. Always a dot. */
const plain = (n: number) => (props.precision === null ? String(n) : n.toFixed(props.precision))
/** What the field shows for a number when it does not have the focus. */
const display = (n: number | null) => {
  if (n === null) return ''
  return props.formatter ? props.formatter(plain(n), { userTyping: false, input: plain(n) }) : plain(n)
}
/** The number in a text, through `parser` when there is one. A lone minus sign or a trailing dot is not a number yet. */
function parse(textValue: string): number | null {
  const raw = props.parser ? String(props.parser(textValue)) : textValue
  const cleaned = raw.trim()
  if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

const current = ref<number | null>(toNumber(props.modelValue))
const text = ref(display(current.value))

watch(
  () => props.modelValue,
  (value) => {
    const next = toNumber(value)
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
const tone = computed(() => (props.disabled ? FIELD_TONE.default! : (FIELD_TONE[state.value] ?? FIELD_TONE.default!)))
const hasBefore = computed(() => Boolean(slots.addonBefore || props.addonBefore))
const hasAfter = computed(() => Boolean(slots.addonAfter || props.addonAfter))
const radius = computed(() => {
  const r = FIELD_RADIUS[size.value]
  if (hasBefore.value && hasAfter.value) return 'rounded-none'
  if (hasBefore.value) return `${r} rounded-l-none`
  if (hasAfter.value) return `${r} rounded-r-none`
  return r
})
const stepper = computed(() => props.look === 'stepper')
const atMin = computed(() => current.value !== null && current.value <= props.min)
const atMax = computed(() => current.value !== null && current.value >= props.max)
const editable = computed(() => !props.disabled && !props.readonly)
const STEPPER_BUTTON = 'flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center text-ink-muted transition-colors duration-fast hover:bg-surface-sunken hover:text-primary-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent motion-reduce:transition-none'
const ADDON = 'flex shrink-0 items-center bg-surface-sunken text-ink-muted inset-ring inset-ring-border-strong'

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
  if (value.trim() === '') return set(null)
  const n = parse(value)
  if (n === null) return
  // Out of range while typing ("1" on the way to "15" with min 10) is settled on blur, not on each key.
  if (n < props.min || n > props.max) return
  set(fix(n))
}

/** Leaving the field settles it: clamp, round, and show the formatted value. An unreadable text goes back. */
function settle() {
  const typed = text.value.trim() === '' ? null : parse(text.value)
  const next = text.value.trim() === '' ? null : typed === null ? current.value : fix(clamp(typed))
  set(next)
  text.value = focused.value && !props.formatter ? (next === null ? '' : plain(next)) : display(next)
}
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
  const stepSize = Number(props.step) || 1
  const places = props.precision ?? Math.max(decimals(stepSize), current.value === null ? 0 : decimals(current.value))
  // From empty: the first step lands on the minimum when there is one, else one step from zero.
  const from = current.value ?? (Number.isFinite(props.min) ? props.min - direction * stepSize * factor : 0)
  const next = fix(clamp(round(from + direction * stepSize * factor, places)))
  set(next)
  text.value = focused.value && !(props.formatter && props.parser) ? plain(next) : display(next)
  emit('step', next, { offset: stepSize * factor, type: direction === 1 ? 'up' : 'down' })
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.isComposing) {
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
    class="i-input-number group/number inline-flex min-w-0 items-stretch align-middle"
    :class="[CONTROL_HEIGHT[size], FIELD_TEXT[size], fieldWidth(rootAttrs.class, stepper ? 'w-[144px]' : 'w-[90px]'), rootAttrs.class]"
    :style="rootAttrs.style"
    :data-size="size"
    :data-look="look"
  >
    <span v-if="hasBefore" class="-mr-px rounded-l-lg" :class="[ADDON, FIELD_PADDING[size]]" data-part="addon-before">
      <slot name="addonBefore">{{ addonBefore }}</slot>
    </span>
    <span class="relative flex min-w-0 flex-1 items-center overflow-hidden" :class="[FIELD_BOX, radius, tone, disabled ? FIELD_DISABLED : null]" data-part="field" data-focus-ring>
      <button
        v-if="stepper && controls"
        type="button"
        tabindex="-1"
        class="border-r border-border"
        :class="STEPPER_BUTTON"
        :disabled="!editable || atMin"
        :aria-label="config.t('ispa.input-number.decrease', 'Decrease')"
        data-part="down"
        @mousedown.prevent
        @click="stepBy(-1)"
      >
        <svg class="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 10h12" /></svg>
      </button>
      <input
        :id="field.id()"
        ref="input"
        class="h-full min-w-0 flex-1 bg-transparent py-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed"
        :class="[NATIVE_CONTROL_RESET, FIELD_PADDING[size], stepper ? 'text-center' : null]"
        v-bind="inputAttrs"
        type="text"
        :inputmode="stepper && precision === 0 ? 'numeric' : 'decimal'"
        autocomplete="off"
        role="spinbutton"
        :aria-valuenow="current ?? undefined"
        :aria-valuemin="Number.isFinite(min) ? min : undefined"
        :aria-valuemax="Number.isFinite(max) ? max : undefined"
        :aria-invalid="state === 'error' ? 'true' : undefined"
        :aria-describedby="field.describedBy(attrs['aria-describedby'])"
        :value="text"
        :placeholder="placeholder || undefined"
        :disabled="disabled"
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
        class="border-l border-border"
        :class="STEPPER_BUTTON"
        :disabled="!editable || atMax"
        :aria-label="config.t('ispa.input-number.increase', 'Increase')"
        data-part="up"
        @mousedown.prevent
        @click="stepBy(1)"
      >
        <svg class="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
      </button>
      <!-- The buttons are for the pointer: the keyboard steps with the arrow keys, so they are not tab stops. -->
      <span
        v-if="!stepper && controls && editable"
        class="absolute inset-y-px right-px flex w-[22px] flex-col border-l border-border bg-surface opacity-0 transition-opacity duration-fast group-focus-within/number:opacity-100 group-hover/number:opacity-100 motion-reduce:transition-none"
        data-part="controls"
      >
        <button
          v-for="direction in [1, -1] as const"
          :key="direction"
          type="button"
          tabindex="-1"
          class="flex min-h-0 flex-1 cursor-pointer items-center justify-center text-ink-faint hover:text-primary-ink disabled:cursor-not-allowed disabled:opacity-40"
          :class="direction === -1 ? 'border-t border-border' : null"
          :disabled="direction === 1 ? atMax : atMin"
          :aria-label="direction === 1 ? config.t('ispa.input-number.increase', 'Increase') : config.t('ispa.input-number.decrease', 'Decrease')"
          :data-part="direction === 1 ? 'up' : 'down'"
          @mousedown.prevent
          @click="stepBy(direction)"
        >
          <svg class="size-2.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="direction === 1 ? 'M4 13l6-6 6 6' : 'M4 7l6 6 6-6'" />
          </svg>
        </button>
      </span>
    </span>
    <span v-if="hasAfter" class="-ml-px rounded-r-lg" :class="[ADDON, FIELD_PADDING[size]]" data-part="addon-after">
      <slot name="addonAfter">{{ addonAfter }}</slot>
    </span>
  </span>
</template>
