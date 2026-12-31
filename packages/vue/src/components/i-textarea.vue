<!--
  What it does: Multi-line text field that can grow with its text and show a character count.
  How to use it: props modelValue, defaultValue, rows, autoSize, placeholder, disabled, readonly, maxlength, showCount, status; slots none; events update:modelValue, change, input, pressEnter, focus, blur.
  Footprint: fluid, height 22px a row plus 10px; one row is 32px.
  Needs: none.
  Docs: https://element.ispa.tech/components/textarea
-->
<script setup lang="ts">
import { recipeClasses, textareaRecipe, isImeKey, createComposition } from '@ispa-tech/element-core'
import { computed, nextTick, onMounted, ref, useAttrs, watch, type PropType } from 'vue'
import { FIELD_DISABLED, fieldWidth } from '../control-size'
import { useFormField } from '../form-field'
import { useRestoredText } from '../form-restored'
import { countGraphemes } from '../text'

// class and style go to the root; every other attribute, listeners included, goes to the textarea.
defineOptions({ name: 'ITextarea', inheritAttrs: false })

type AutoSize = boolean | { minRows?: number; maxRows?: number }

const props = defineProps({
  modelValue: { type: [String, Number] as PropType<string | number | null>, default: null },
  defaultValue: { type: [String, Number] as PropType<string | number | null>, default: null },
  rows: { type: [Number, String] as PropType<number | string>, default: 2 },
  /** Grow with the text: `true`, or `{ minRows, maxRows }` to bound it. */
  autoSize: { type: [Boolean, Object] as PropType<AutoSize>, default: false },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  maxlength: { type: [Number, String] as PropType<number | string | null>, default: null },
  showCount: { type: Boolean, default: false },
  /** `error` or `warning`. Inside a form item, the item's state applies when this is empty. */
  status: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'change', 'input', 'pressEnter', 'focus', 'blur'])

const attrs = useAttrs()
const field = useFormField()

const textarea = ref<HTMLTextAreaElement | null>(null)
const text = ref(String(props.modelValue ?? props.defaultValue ?? ''))
useRestoredText(props, () => textarea.value, (typed) => (text.value = typed))
// The height is written to the element, not bound: a measure clears it, and a binding with an unchanged value would not
// write it back.
let sized = false
const overflow = ref<string | undefined>(undefined)

const state = computed(() => props.status || field.status())
const off = computed(() => props.disabled || field.disabled())
const parts = computed(() => recipeClasses(textareaRecipe, { tone: off.value ? 'default' : state.value, height: props.autoSize ? false : 'drag' }).parts)
const count = computed(() => {
  const n = countGraphemes(text.value)
  return props.maxlength === null || props.maxlength === '' ? String(n) : `${n} / ${props.maxlength}`
})
const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style as never }))
const areaAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

/** Fit the height to the text, between the row bounds. The browser measures: the height is reset first. */
function resize() {
  const el = textarea.value
  if (!el || !props.autoSize) {
    // A height the person dragged is not ours to take away.
    if (el && sized) el.style.height = ''
    sized = false
    overflow.value = undefined
    return
  }
  const bounds = typeof props.autoSize === 'object' ? props.autoSize : {}
  const style = getComputedStyle(el)
  const line = parseFloat(style.lineHeight) || 20
  const box = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0)
  el.style.height = 'auto'
  let next = el.scrollHeight
  if (bounds.minRows) next = Math.max(next, bounds.minRows * line + box)
  let capped = false
  if (bounds.maxRows && next > bounds.maxRows * line + box) {
    next = bounds.maxRows * line + box
    capped = true
  }
  el.style.height = `${next}px`
  sized = true
  // No scrollbar flashes while the field can still grow.
  overflow.value = capped ? 'auto' : 'hidden'
}

watch(
  () => props.modelValue,
  (value) => {
    const next = String(value ?? '')
    if (next !== text.value) text.value = next
  },
)
watch([text, () => props.autoSize], () => nextTick(resize))
onMounted(resize)

const composition = createComposition()
function commit(event: Event) {
  const value = (event.target as HTMLTextAreaElement).value
  text.value = value
  emit('update:modelValue', value)
  emit('input', event)
  emit('change', event)
  field.onFieldChange()
}
function onInput(event: Event) {
  // The text is held back, but kept: a render in the middle of a composition must not put the old text back.
  if (composition.holds(event)) text.value = (event.target as HTMLTextAreaElement).value
  else commit(event)
}
function onCompositionEnd(event: Event) {
  composition.end()
  commit(event)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !isImeKey(event) && !composition.on) emit('pressEnter', event)
}
function onBlur(event: FocusEvent) {
  // Left without an end: the text counts as it is.
  if (composition.end()) commit(event)
  emit('blur', event)
  field.onFieldBlur()
}

defineExpose({ focus: () => textarea.value?.focus(), blur: () => textarea.value?.blur(), resize, /** The native textarea element. */ textarea })
</script>

<template>
  <span class="i-textarea relative block min-w-0 text-sm pointer-coarse:text-base" :class="[fieldWidth(rootAttrs.class, 'w-full'), rootAttrs.class]" :style="rootAttrs.style">
    <span :class="[parts.field, off ? FIELD_DISABLED : readonly ? 'bg-surface-sunken' : null]" data-part="field" data-focus-ring>
      <textarea
        :id="field.id()"
        ref="textarea"
        :class="[parts.input, autoSize || off ? 'resize-none' : null]"
        :style="{ overflowY: overflow as never }"
        v-bind="areaAttrs"
        :rows="autoSize ? (typeof autoSize === 'object' && autoSize.minRows) || 1 : rows"
        :value="text"
        :placeholder="placeholder || undefined"
        :disabled="off"
        :readonly="readonly"
        :maxlength="maxlength ?? undefined"
        :aria-invalid="state === 'error' ? 'true' : undefined"
        :aria-required="($attrs['aria-required'] as 'true' | 'false' | undefined) ?? field.required()"
        :aria-describedby="field.describedBy(attrs['aria-describedby'])"
        @input="onInput"
        @compositionstart="composition.start"
        @compositionend="onCompositionEnd"
        @keydown="onKeydown"
        @focus="emit('focus', $event)"
        @blur="onBlur"
      />
    </span>
    <span v-if="showCount" :class="parts.count" data-part="count">{{ count }}</span>
  </span>
</template>
