<!--
  What it does: Single-line text field with an optional clear button, character count, password toggle, search button, and text attached before or after it.
  How to use it: props modelValue, defaultValue, type, size, placeholder, disabled, readonly, maxlength, allowClear, showCount, visibilityToggle, addonBefore, addonAfter, status, suggest, suggestDomains; slots prefix, suffix, addonBefore, addonAfter; events update:modelValue, change, input, pressEnter, search, focus, blur.
  Footprint: fluid, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: none.
  Docs: https://element.ispa.io/components/input
-->
<script setup lang="ts">
import { suggestEmailDomain } from '@ispa-tech/element-core'
import { computed, nextTick, ref, useAttrs, useSlots, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { CONTROL_HEIGHT, controlSize, FIELD_BOX, FIELD_DISABLED, FIELD_PADDING, FIELD_RADIUS, FIELD_TEXT, FIELD_TONE, fieldWidth, NATIVE_CONTROL_RESET } from '../control-size'
import { useFormField } from '../form-field'
import { CLOSE_ICON } from '../icons'
import { countGraphemes } from '../text'

// class and style go to the root; every other attribute, listeners included, goes to the input.
defineOptions({ name: 'IInput', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: [String, Number] as PropType<string | number | null>, default: null },
  /** The value to start from when `modelValue` is not bound. */
  defaultValue: { type: [String, Number] as PropType<string | number | null>, default: null },
  /** `text`, `password` (with a show and hide button), `search` (with a search button) or another input type. */
  type: { type: String, default: 'text' },
  size: { type: String, default: 'base' },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  maxlength: { type: [Number, String] as PropType<number | string | null>, default: null },
  /** A button that empties the field, shown while it has a value. */
  allowClear: { type: Boolean, default: false },
  /** The number of characters, and the limit when `maxlength` is set. */
  showCount: { type: Boolean, default: false },
  /** With `type="password"`: false leaves the show and hide button out. */
  visibilityToggle: { type: Boolean, default: true },
  /** Text attached before the field. The `addonBefore` slot overrides it. */
  addonBefore: { type: String, default: '' },
  /** Text attached after the field. The `addonAfter` slot overrides it. */
  addonAfter: { type: String, default: '' },
  /** `error` or `warning`. Inside a form item, the item's state applies when this is empty. */
  status: { type: String, default: '' },
  /** With `type="email"`: on blur, offer the nearest known mail domain when the typed one looks like a typo. Never an error, never blocks. */
  suggest: { type: Boolean, default: false },
  /** The domains `suggest` compares with, instead of the built-in list. */
  suggestDomains: { type: Array as PropType<string[]>, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'change', 'input', 'pressEnter', 'search', 'focus', 'blur'])

const attrs = useAttrs()
const slots = useSlots()
const config = useIspaConfig()
const field = useFormField()

const input = ref<HTMLInputElement | null>(null)
const text = ref(String(props.modelValue ?? props.defaultValue ?? ''))
watch(
  () => props.modelValue,
  (value) => {
    const next = String(value ?? '')
    if (next !== text.value) text.value = next
  },
)

const size = computed(() => controlSize(props.size))
const isPassword = computed(() => props.type === 'password')
const isSearch = computed(() => props.type === 'search')
const visible = ref(false)
// A search field is a text field with a button: the native search type adds a clear button of its own.
const nativeType = computed(() => (isPassword.value ? (visible.value ? 'text' : 'password') : isSearch.value ? 'text' : props.type))
const state = computed(() => props.status || field.status())
const tone = computed(() => (props.disabled ? FIELD_TONE.default! : (FIELD_TONE[state.value] ?? FIELD_TONE.default!)))
const hasBefore = computed(() => Boolean(slots.addonBefore || props.addonBefore))
const hasAfter = computed(() => Boolean(slots.addonAfter || props.addonAfter || isSearch.value))
const canClear = computed(() => props.allowClear && text.value !== '' && !props.disabled && !props.readonly)
const count = computed(() => {
  const n = countGraphemes(text.value)
  return props.maxlength === null || props.maxlength === '' ? String(n) : `${n} / ${props.maxlength}`
})

// Email suggestion. The root wraps so the line sits under the field; every part of the row keeps the height of the size.
const SUGGEST_ROW: Record<string, string> = {
  xs: 'flex-wrap [&>:not([data-part=suggestion])]:h-6',
  sm: 'flex-wrap [&>:not([data-part=suggestion])]:h-7',
  base: 'flex-wrap [&>:not([data-part=suggestion])]:h-8',
  md: 'flex-wrap [&>:not([data-part=suggestion])]:h-9',
  lg: 'flex-wrap [&>:not([data-part=suggestion])]:h-10',
}
const suggesting = computed(() => props.suggest && props.type === 'email')
const suggestion = ref('')
const suggestionParts = computed(() => {
  const template = config.t('ispa.input.email-suggest', 'Did you mean {email}?')
  const at = template.indexOf('{email}')
  return at < 0 ? [template, ''] : [template.slice(0, at), template.slice(at + 7)]
})
/** The typed value is not touched: the person decides. */
function applySuggestion() {
  const el = input.value
  if (!el || !suggestion.value) return
  el.value = suggestion.value
  // The field's own input event carries the change, so listeners see what a keystroke would give them.
  el.dispatchEvent(new Event('input', { bubbles: true }))
  suggestion.value = ''
  el.focus()
}

const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style as never }))
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

// The side that touches an addon is square, so the two read as one box.
const radius = computed(() => {
  const r = FIELD_RADIUS[size.value]
  if (hasBefore.value && hasAfter.value) return 'rounded-none'
  if (hasBefore.value) return `${r} rounded-l-none`
  if (hasAfter.value) return `${r} rounded-r-none`
  return r
})
const ADDON = 'flex shrink-0 items-center bg-surface-sunken text-ink-muted inset-ring inset-ring-border-strong'

// While an input method composes (Vietnamese Telex, Chinese pinyin), the text in the field is not final.
let composing = false
function commit(event: Event) {
  const value = (event.target as HTMLInputElement).value
  text.value = value
  // A suggestion belongs to the text it was made for.
  suggestion.value = ''
  emit('update:modelValue', value)
  emit('input', event)
  emit('change', event)
  field.onFieldChange()
}
function onInput(event: Event) {
  // The text is held back, but kept: a render in the middle of a composition must not put the old text back.
  if (composing) return void (text.value = (event.target as HTMLInputElement).value)
  commit(event)
}
function onCompositionEnd(event: Event) {
  composing = false
  commit(event)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.isComposing || composing) return
  emit('pressEnter', event)
  if (isSearch.value) emit('search', text.value, event)
}
function onBlur(event: FocusEvent) {
  suggestion.value = suggesting.value ? (suggestEmailDomain(text.value, props.suggestDomains) ?? '') : ''
  emit('blur', event)
  field.onFieldBlur()
}

function clear(event: MouseEvent) {
  const el = input.value
  if (!el) return
  // The field's own input event carries the change, so listeners see what a keystroke would give them.
  el.value = ''
  el.dispatchEvent(new Event('input', { bubbles: true }))
  if (isSearch.value) emit('search', '', event)
  el.focus()
}

/** Show or hide the password. Changing the input type drops the caret in some browsers: it is put back. */
async function toggleVisible(event: MouseEvent) {
  // Pressed with the keyboard, the button keeps the focus.
  if (document.activeElement === event.currentTarget) return void (visible.value = !visible.value)
  const el = input.value
  const selection = el ? ([el.selectionStart, el.selectionEnd] as const) : null
  visible.value = !visible.value
  await nextTick()
  if (!el) return
  el.focus()
  if (selection && selection[0] !== null && selection[1] !== null) el.setSelectionRange(selection[0], selection[1])
}

defineExpose({
  focus: () => input.value?.focus(),
  blur: () => input.value?.blur(),
  select: () => input.value?.select(),
  /** The native input element. */
  input,
})
</script>

<template>
  <span class="i-input inline-flex min-w-0 items-stretch align-middle" :class="[suggesting ? SUGGEST_ROW[size] : CONTROL_HEIGHT[size], FIELD_TEXT[size], fieldWidth(rootAttrs.class, 'w-full'), rootAttrs.class]" :style="rootAttrs.style" :data-size="size">
    <span v-if="hasBefore" class="-mr-px rounded-l-lg" :class="[ADDON, FIELD_PADDING[size]]" data-part="addon-before">
      <slot name="addonBefore">{{ addonBefore }}</slot>
    </span>
    <span
      class="relative flex min-w-0 flex-1 items-center gap-1.5"
      :class="[FIELD_BOX, FIELD_PADDING[size], radius, tone, disabled ? FIELD_DISABLED : null]"
      data-part="field"
      data-focus-ring
    >
      <span v-if="$slots.prefix" class="flex shrink-0 items-center text-ink-muted" data-part="prefix"><slot name="prefix" /></span>
      <input
        :id="field.id()"
        ref="input"
        class="h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed"
        :class="NATIVE_CONTROL_RESET"
        v-bind="inputAttrs"
        :type="nativeType"
        :value="text"
        :placeholder="placeholder || undefined"
        :disabled="disabled"
        :readonly="readonly"
        :maxlength="maxlength ?? undefined"
        :aria-invalid="state === 'error' ? 'true' : undefined"
        :aria-describedby="field.describedBy(attrs['aria-describedby'])"
        @input="onInput"
        @compositionstart="composing = true"
        @compositionend="onCompositionEnd"
        @keydown="onKeydown"
        @focus="emit('focus', $event)"
        @blur="onBlur"
      />
      <!-- Not a tab stop: Tab goes from field to field. The keyboard clears with select-all and delete. -->
      <button
        v-if="canClear"
        type="button"
        tabindex="-1"
        class="relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-faint before:absolute before:-inset-1 hover:text-ink-muted"
        :aria-label="config.t('ispa.input.clear', 'Clear')"
        data-part="clear"
        @mousedown.prevent
        @click="clear"
      >
        <svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path :d="CLOSE_ICON" /></svg>
      </button>
      <span v-if="showCount" class="shrink-0 text-xs text-ink-faint tabular-nums" data-part="count">{{ count }}</span>
      <span v-if="$slots.suffix" class="flex shrink-0 items-center text-ink-muted" data-part="suffix"><slot name="suffix" /></span>
      <button
        v-if="isPassword && visibilityToggle"
        type="button"
        class="relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-faint before:absolute before:-inset-1 hover:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus disabled:cursor-not-allowed"
        :disabled="disabled"
        :aria-label="config.t('ispa.input.show_password', 'Show password')"
        :aria-pressed="visible ? 'true' : 'false'"
        data-part="visibility"
        @mousedown.prevent
        @click="toggleVisible"
      >
        <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" />
          <circle cx="10" cy="10" r="2.25" />
          <path v-if="!visible" d="M3.5 3.5l13 13" />
        </svg>
      </button>
    </span>
    <span v-if="$slots.addonAfter || addonAfter" class="-ml-px rounded-r-lg" :class="[ADDON, FIELD_PADDING[size]]" data-part="addon-after">
      <slot name="addonAfter">{{ addonAfter }}</slot>
    </span>
    <button
      v-else-if="isSearch"
      type="button"
      tabindex="-1"
      class="-ml-px flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center rounded-r-lg bg-surface text-ink-muted inset-ring inset-ring-border-strong hover:text-primary-ink hover:inset-ring-primary disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-faint"
      :disabled="disabled"
      :aria-label="config.t('ispa.input.search', 'Search')"
      data-part="search"
      @mousedown.prevent
      @click="emit('search', text, $event)"
    >
      <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
        <circle cx="9" cy="9" r="5.25" />
        <path d="M13 13l4 4" />
      </svg>
    </button>
    <!-- The live region exists before the first suggestion, so a screen reader announces it when it arrives. -->
    <span v-if="suggesting" class="basis-full" aria-live="polite" aria-atomic="true" data-part="suggestion">
      <span v-if="suggestion" class="block pt-1 text-xs text-ink-muted" data-part="suggestion-text">
        {{ suggestionParts[0] }}<button
          type="button"
          class="cursor-pointer rounded-sm font-medium text-primary-ink underline underline-offset-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          data-part="apply"
          @click="applySuggestion"
        >{{ suggestion }}</button>{{ suggestionParts[1] }}
      </span>
    </span>
  </span>
</template>
