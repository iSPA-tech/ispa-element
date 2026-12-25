<!--
  What it does: One field for a verification code, drawn as separate boxes, that accepts typing, pasting and autofill.
  How to use it: props modelValue, length, kind, masked, disabled, invalid, autofocus, name, label; slots none; events update:modelValue, complete.
  Footprint: fixed, min-width 6 cells of 40px with 8px gaps: 288px at 320px wide, height 44px.
  Needs: none.
  Docs: https://element.ispa.tech/components/otp-input
-->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { activeCell, sanitizeOtp } from '@ispa-tech/element-core'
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
const active = computed(() => (focused.value && !props.disabled ? activeCell(value.value, size.value) : -1))
const name = computed(() => props.label || config.t('ispa.otp-input.label', 'Verification code'))

function commit(raw: string) {
  const next = clean(raw)
  if (input.value && input.value.value !== next) input.value.value = next
  if (next !== value.value) {
    value.value = next
    emit('update:modelValue', next)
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
function onInput(event: Event) {
  commit((event.target as HTMLInputElement).value)
}
// The browser cuts a paste to `maxlength` before it can be cleaned, so a paste is read whole here.
function onPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text') ?? ''
  event.preventDefault()
  commit(text)
}

onMounted(() => {
  if (input.value) input.value.value = value.value
  if (props.autofocus) input.value?.focus()
})
watch(value, (next) => {
  if (input.value && input.value.value !== next) input.value.value = next
})
</script>

<template>
  <div class="i-otp-input group relative inline-flex gap-2" :data-invalid="invalid ? 'true' : undefined" :data-disabled="disabled ? 'true' : undefined" v-bind="{ ...$attrs, 'aria-describedby': undefined }" @click="input?.focus()">
    <div
      v-for="(char, index) in cells"
      :key="index"
      data-part="cell"
      aria-hidden="true"
      class="grid size-11 place-items-center rounded-lg bg-surface text-lg font-semibold text-ink tabular-nums inset-ring inset-ring-border-strong data-[active=true]:inset-ring-2 data-[active=true]:inset-ring-focus max-[360px]:size-10 expressive:transition-shadow expressive:duration-fast"
      :class="[
        invalid ? 'inset-ring-danger' : '',
        disabled ? 'bg-surface-sunken text-ink-faint' : '',
      ]"
      :data-active="active === index ? 'true' : undefined"
    >{{ char && masked ? '•' : char }}</div>
    <input
      ref="input"
      type="text"
      class="absolute inset-0 size-full bg-transparent rounded-lg text-transparent caret-transparent outline-0 selection:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus disabled:cursor-not-allowed"
      autocomplete="one-time-code"
      autocapitalize="off"
      spellcheck="false"
      :inputmode="mode === 'numeric' ? 'numeric' : 'text'"
      :maxlength="size"
      :name="props.name || undefined"
      :aria-label="name"
      :aria-invalid="invalid ? 'true' : undefined"
      :aria-describedby="field.describedBy($attrs['aria-describedby'])"
      :disabled="disabled"
      @input="onInput"
      @paste="onPaste"
      @focus="focused = true; placeCaret()"
      @blur="focused = false"
      @click.stop="placeCaret()"
      @select="placeCaret()"
    />
  </div>
</template>
