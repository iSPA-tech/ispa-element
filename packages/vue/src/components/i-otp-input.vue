<!--
  What it does: One field for a verification code, drawn as separate boxes, that accepts typing, pasting and autofill.
  How to use it: props modelValue, length, kind, masked, disabled, invalid, autofocus, name, label; slots none; events update:modelValue, complete.
  Footprint: fixed, min-width 6 cells of 40px with 8px gaps: 288px at 320px wide, height 44px.
  Needs: none.
  Docs: https://element.ispa.tech/components/otp-input
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { activeCell, onRestored, sanitizeOtp } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import { useFormField } from '../form-field'

// Page attributes go to the root, bound by hand: `aria-describedby` belongs to the input.
defineOptions({ name: 'IOtpInput', inheritAttrs: false })

const props = defineProps({
  /** The code. Works with `v-model`. */
  modelValue: { type: String, default: '' },
  /** Number of characters. */
  length: { type: Number, default: 6 },
  /** `numeric` or `alphanumeric`. */
  kind: { type: String, default: 'numeric' },
  /** Show a dot in each box; the value is still the real code. */
  masked: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  /** Focus the field when it mounts. */
  autofocus: { type: Boolean, default: false },
  /** Name posted with a form. */
  name: { type: String, default: '' },
  /** Accessible name of the field. */
  label: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void; (e: 'complete', value: string): void }>()

const config = useIspaConfig()
const field = useFormField()
const off = computed(() => props.disabled || field.disabled())
const bad = computed(() => props.invalid || field.status() === 'error')
const input = ref<HTMLInputElement | null>(null)
const focused = ref(false)
const mode = computed(() => (props.kind === 'alphanumeric' ? 'alphanumeric' : 'numeric'))
const size = computed(() => (Number.isFinite(props.length) ? Math.max(0, Math.floor(props.length)) : 0))
const clean = (raw: string) => sanitizeOtp(raw, size.value, mode.value)

const value = ref(clean(props.modelValue))
// `complete` fires once per finished code: again only after the value was changed (here or by the page) and finished again.
let completed: string | null = value.value.length === size.value && size.value > 0 ? value.value : null
watch(() => props.modelValue, (next) => {
  const code = clean(next)
  // The page set another code, or cleared it after a failed check: typing the old one again completes it again.
  if (code !== value.value) completed = size.value > 0 && code.length === size.value ? code : null
  value.value = code
})

const cells = computed(() => Array.from({ length: size.value }, (_, i) => value.value[i] ?? ''))
const active = computed(() => (focused.value && !off.value ? activeCell(value.value, size.value) : -1))
const name = computed(() => props.label || config.t('ispa.otp-input.label', 'Verification code'))

function commit(raw: string) {
  const next = clean(raw)
  if (input.value && input.value.value !== next) input.value.value = next
  if (next !== value.value) {
    value.value = next
    emit('update:modelValue', next)
    field.onFieldChange()
  }
  if (size.value > 0 && next.length === size.value) {
    if (completed !== next) {
      completed = next
      emit('complete', next)
    }
  } else completed = null
  placeCaret()
}
function placeCaret() {
  const el = input.value
  if (el && document.activeElement === el) el.setSelectionRange(el.value.length, el.value.length)
}
function onBlur() {
  focused.value = false
  field.onFieldBlur()
}
function onInput(event: Event) {
  commit((event.target as HTMLInputElement).value)
}
// The browser cuts a paste to `maxlength` before it can be cleaned, so a paste is read whole here.
function onPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text') ?? ''
  event.preventDefault()
  commit(text)
}

let stopRestored = () => {}
onMounted(() => {
  const el = input.value
  if (el) {
    el.value = value.value
    stopRestored = onRestored(el, () => (el.value = value.value))
  }
  if (props.autofocus) input.value?.focus()
})
onBeforeUnmount(() => stopRestored())
watch(value, (next) => {
  if (input.value && input.value.value !== next) input.value.value = next
})
</script>

<template>
  <div class="i-otp-input group relative inline-flex max-w-full gap-2 max-[360px]:gap-1.5" :data-invalid="bad ? 'true' : undefined" :data-disabled="off ? 'true' : undefined" v-bind="{ ...$attrs, 'aria-describedby': undefined }" @click="input?.focus()">
    <div
      v-for="(char, index) in cells"
      :key="index"
      data-part="cell"
      aria-hidden="true"
      class="grid size-11 min-w-0 place-items-center rounded-md bg-surface text-lg font-semibold text-ink tabular-nums inset-ring inset-ring-border-strong data-[active=true]:inset-ring-focus data-[active=true]:ring-3 data-[active=true]:ring-focus/20 max-[360px]:size-10 expressive:transition-shadow expressive:duration-fast"
      :class="[
        bad ? 'inset-ring-danger' : '',
        off ? 'bg-surface-sunken text-ink-faint' : '',
      ]"
      :data-active="active === index ? 'true' : undefined"
    >{{ char && masked ? '•' : char }}</div>
    <input
      :id="field.id()"
      ref="input"
      type="text"
      class="absolute inset-0 size-full bg-transparent rounded-md text-transparent caret-transparent outline-focus/20 selection:bg-transparent focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-not-allowed"
      autocomplete="one-time-code"
      autocapitalize="off"
      spellcheck="false"
      :inputmode="mode === 'numeric' ? 'numeric' : 'text'"
      :maxlength="size"
      :name="props.name || undefined"
      :aria-label="name"
      :aria-invalid="bad ? 'true' : undefined"
      :aria-required="($attrs['aria-required'] as 'true' | 'false' | undefined) ?? field.required()"
      :aria-describedby="field.describedBy($attrs['aria-describedby'])"
      :disabled="off"
      @input="onInput"
      @paste="onPaste"
      @focus="focused = true; placeCaret()"
      @blur="onBlur"
      @click.stop="placeCaret()"
      @select="placeCaret()"
    />
  </div>
</template>
