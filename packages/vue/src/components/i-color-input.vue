<!--
  What it does: A colour field with a native colour swatch, a hex text box, optional preset swatches and an optional contrast check against a background.
  How to use it: props modelValue, presets, contrastWith, name, disabled, size, placeholder, status; slots none; events update:modelValue, change.
  Footprint: fluid, height the control height of the size (24px xs, 28px sm, 32px base, 36px md, 40px lg), plus one row of 32px presets when given, plus one text line for the contrast.
  Needs: none.
  Docs: https://element.ispa.tech/components/color-input
-->
<script setup lang="ts">
import { contrastRatio, parseHex, passesAA, isImeKey } from '@ispa-tech/element-core'
import { computed, ref, useAttrs, useId, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { FIELD_BOX, FIELD_DISABLED, FIELD_RADIUS, FIELD_TEXT, FIELD_TONE, NATIVE_CONTROL_RESET } from '../control-size'
import { useFormField } from '../form-field'
import { useRestored } from '../form-restored'
import { useHeldText } from '../pickers/use-held-text'

// Page attributes go to the root, bound by hand: `aria-describedby` belongs to the hex box.
defineOptions({ name: 'IColorInput', inheritAttrs: false })

const props = defineProps({
  /** The colour as `#rrggbb`, or an empty string for no colour. Works with `v-model`. */
  modelValue: { type: String, default: '' },
  /** Preset colours, as hex text. */
  presets: { type: Array as PropType<string[]>, default: () => [] },
  /** A background colour: when it is valid, the contrast of the value on it is shown. */
  contrastWith: { type: String, default: '' },
  /** The name of the hex box, so a plain form posts the value. */
  name: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  /** `xs`, `sm`, `base`, `md` or `lg`. */
  size: { type: String, default: 'base' },
  placeholder: { type: String, default: '#000000' },
  /** `error`. Inside a form item, the item's state applies when this is empty. */
  status: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void; (e: 'change', value: string): void }>()

const attrs = useAttrs()
const config = useIspaConfig()
const field = useFormField()
const uid = useId()

// Literal class names so the Tailwind scanner finds them.
const SIZES = {
  xs: { box: 'h-(--control-h-xs)', swatch: 'size-6', pad: 'px-2' },
  sm: { box: 'h-(--control-h-sm)', swatch: 'size-7', pad: 'px-2' },
  base: { box: 'h-(--control-h)', swatch: 'size-8', pad: 'px-[11px]' },
  md: { box: 'h-(--control-h-md)', swatch: 'size-9', pad: 'px-3' },
  lg: { box: 'h-(--control-h-lg)', swatch: 'size-10', pad: 'px-3' },
} as const
const sizeName = computed(() => (props.size in SIZES ? (props.size as keyof typeof SIZES) : 'base'))
const dims = computed(() => SIZES[sizeName.value])

/** The last valid colour, and the text in the box (which may be half typed or wrong). */
const value = ref(parseHex(props.modelValue) ?? '')
const draft = ref(value.value)
const invalid = ref(false)
useRestored()
watch(
  () => props.modelValue,
  (next) => {
    const hex = parseHex(next) ?? ''
    if (hex !== value.value || draft.value !== hex) {
      value.value = hex
      draft.value = hex
      invalid.value = false
    }
  },
)

function setValue(hex: string, changed: boolean) {
  const moved = hex !== value.value
  value.value = hex
  draft.value = hex
  invalid.value = false
  if (moved) emit('update:modelValue', hex)
  if (changed && moved) emit('change', hex)
  if (moved) field.onFieldChange()
}

/** Blur or Enter in the hex box: take the text when it is a colour, keep the last colour and say so when it is not. */
function commitText() {
  const text = draft.value.trim()
  if (text === '') return setValue('', true)
  const hex = parseHex(text)
  if (hex === null) {
    invalid.value = true
    return
  }
  setValue(hex, true)
}
// A form that is submitted while the box holds other text reads it first, and is refused when it is not a colour: the old one is not sent in its place.
const hexBox = ref<HTMLInputElement | null>(null)
const wrongText = computed(() => config.t('ispa.color-input.invalid', 'Enter a color like #1a2b3c'))
const unread = () => draft.value !== value.value
useHeldText({
  inputs: () => [hexBox.value],
  problems: () => [invalid.value ? wrongText.value : ''],
  unread,
  settle: () => unread() && commitText(),
  keepsTyping: () => (draft.value.trim() === '' ? '' : parseHex(draft.value)) !== value.value,
  cancel: () => {
    draft.value = value.value
    invalid.value = false
  },
  reset: () => {
    value.value = draft.value = parseHex(props.modelValue) ?? ''
    invalid.value = false
  },
  hush: () => (invalid.value = false),
  texts: () => [draft.value],
  off: () => props.disabled,
  // The message shows under the box, and nothing else has to hear of it.
  report: () => {},
})
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !isImeKey(event)) commitText()
}
function onSwatchInput(event: Event) {
  const hex = parseHex((event.target as HTMLInputElement).value)
  if (hex !== null) setValue(hex, false)
}
function onSwatchChange(event: Event) {
  // Black is what the swatch shows for no colour: confirming it moves nothing, so no `input` came before.
  onSwatchInput(event)
  if (value.value !== '') emit('change', value.value)
}

const list = computed(() => [...new Set(props.presets.map((p) => parseHex(p)).filter((p): p is string => p !== null))])
const stop = computed(() => {
  const at = list.value.indexOf(value.value)
  return at < 0 ? 0 : at
})
const group = ref<HTMLElement | null>(null)
function onPresetKey(event: KeyboardEvent, index: number) {
  const last = list.value.length - 1
  const to =
    event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (index === last ? 0 : index + 1)
    : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (index === 0 ? last : index - 1)
    : event.key === 'Home' ? 0
    : event.key === 'End' ? last
    : -1
  if (to < 0) return
  event.preventDefault()
  setValue(list.value[to]!, true)
  group.value?.querySelectorAll<HTMLElement>('[data-part="preset"]')[to]?.focus()
}
/** A check mark that reads on the colour: white or black, whichever has more contrast. */
const markOn = (hex: string) => (contrastRatio(hex, '#ffffff') >= contrastRatio(hex, '#000000') ? 'text-white' : 'text-black')

const background = computed(() => parseHex(props.contrastWith))
const ratio = computed(() => (background.value !== null && value.value !== '' ? contrastRatio(value.value, background.value) : null))
const contrastText = computed(() => {
  if (ratio.value === null) return ''
  const head = config.t('ispa.color-input.contrast', 'Contrast {ratio}:1').replace('{ratio}', String(ratio.value))
  return `${head} · ${passesAA(ratio.value) ? config.t('ispa.color-input.pass', 'Passes AA') : config.t('ispa.color-input.fail', 'Fails AA')}`
})

const state = computed(() => props.status || (invalid.value ? 'error' : field.status()))
const off = computed(() => props.disabled || field.disabled())
const tone = computed(() => (off.value ? FIELD_TONE.default! : (FIELD_TONE[state.value] ?? FIELD_TONE.default!)))
const hexId = computed(() => field.id() ?? `${uid}-hex`)
const errorId = `${uid}-error`
const contrastId = `${uid}-contrast`
const describedby = computed(() => field.describedBy(attrs['aria-describedby'], background.value !== null && contrastId, errorId))
</script>

<template>
  <div class="i-color-input flex min-w-0 flex-col gap-2 pointer-coarse:text-base" :data-size="sizeName" :data-disabled="off ? 'true' : undefined" v-bind="{ ...attrs, 'aria-describedby': undefined }">
    <div class="flex items-stretch gap-2">
      <input
        type="color"
        class="shrink-0 cursor-pointer appearance-none overflow-hidden border-0 bg-transparent p-0 inset-ring inset-ring-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
        :class="[dims.swatch, FIELD_RADIUS[sizeName]]"
        :value="value || '#000000'"
        :disabled="off"
        :aria-label="config.t('ispa.color-input.choose', 'Choose a color')"
        data-part="swatch"
        @input="onSwatchInput"
        @change="onSwatchChange"
      />
      <span
        class="flex min-w-0 flex-1 items-center"
        :class="[FIELD_BOX, FIELD_TEXT[sizeName], dims.box, dims.pad, FIELD_RADIUS[sizeName], tone, off ? FIELD_DISABLED : null]"
        data-part="field"
        data-focus-ring
      >
        <input
          :id="hexId"
          ref="hexBox"
          v-model="draft"
          type="text"
          class="h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed"
          :class="NATIVE_CONTROL_RESET"
          inputmode="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          :name="name || undefined"
          :placeholder="placeholder || undefined"
          :disabled="off"
          :aria-label="config.t('ispa.color-input.hex', 'Hex color code')"
          :aria-invalid="invalid || state === 'error' ? 'true' : undefined"
          :aria-required="($attrs['aria-required'] as 'true' | 'false' | undefined) ?? field.required()"
          :aria-describedby="describedby"
          @input="invalid = false"
          @blur="commitText(); field.onFieldBlur()"
          @keydown="onKeydown"
        />
      </span>
    </div>
    <p :id="errorId" class="m-0 text-xs text-danger-ink" aria-live="polite" :hidden="!invalid" data-part="error">{{ invalid ? wrongText : '' }}</p>
    <div v-if="list.length" ref="group" class="flex flex-wrap gap-2" role="radiogroup" :aria-label="config.t('ispa.color-input.presets', 'Preset colors')" data-part="presets">
      <button
        v-for="(hex, index) in list"
        :key="hex"
        type="button"
        role="radio"
        class="group grid size-8 shrink-0 cursor-pointer place-items-center rounded-full inset-ring inset-ring-black/15 forced-color-adjust-none transition-shadow duration-fast ease-standard motion-reduce:transition-none aria-checked:ring-2 aria-checked:ring-ink aria-checked:ring-offset-2 aria-checked:ring-offset-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 expressive:duration-base"
        :style="{ backgroundColor: hex }"
        :aria-checked="hex === value ? 'true' : 'false'"
        :aria-label="hex"
        :tabindex="index === stop ? 0 : -1"
        :disabled="off"
        data-part="preset"
        @click="setValue(hex, true)"
        @keydown="onPresetKey($event, index)"
      >
        <svg class="hidden size-4 group-aria-checked:block" :class="markOn(hex)" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
      </button>
    </div>
    <p
      v-if="background !== null"
      :id="contrastId"
      class="group/contrast m-0 flex items-center gap-1.5 text-xs text-ink-muted data-[pass=false]:text-danger-ink data-[pass=true]:text-success-ink"
      aria-live="polite"
      :data-pass="ratio === null ? undefined : String(passesAA(ratio))"
      data-part="contrast"
    >
      <svg class="hidden size-4 shrink-0 group-data-[pass=true]/contrast:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
      <svg class="hidden size-4 shrink-0 group-data-[pass=false]/contrast:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
      <span data-part="contrast-text">{{ contrastText }}</span>
    </p>
  </div>
</template>
