<!--
  What it does: Text field that suggests values while the person types; any text is allowed.
  How to use it: props modelValue, options, placeholder, disabled, allowClear, filterOption, optionsFor, size, status; slots none; events update:modelValue, change, search, select, clear, dropdownVisibleChange, focus, blur.
  Footprint: fluid, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: none.
  Docs: https://element.ispa.tech/components/auto-complete
-->
<script setup lang="ts">
import { GLASS, OPTION_STAGGER, PANEL_POP, STAGGER_LIMIT } from '../expressive-classes'
import { floatTarget } from '../overlays-float'
import { anchorTo, createListbox, isOldAnswer, isImeKey, createComposition, plainText } from '@ispa-tech/element-core'
import { computed, nextTick, onBeforeUnmount, ref, useAttrs, useId, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { CONTROL_HEIGHT, controlSize, FIELD_BOX, FIELD_DISABLED, FIELD_PADDING, FIELD_RADIUS, FIELD_TEXT, FIELD_TONE, fieldWidth, NATIVE_CONTROL_RESET } from '../control-size'
import { useFormField } from '../form-field'
import { CLOSE_ICON } from '../icons'
import { entriesFromData, type SelectEntry } from '../select-options'
import { useOnPage } from '../composables/on-page'

const onPage = useOnPage()

// class and style go to the root; every other attribute goes to the input.
defineOptions({ name: 'IAutoComplete', inheritAttrs: false })

type Filter = boolean | ((input: string, option: Record<string, unknown>) => boolean)

const props = defineProps({
  modelValue: { type: [String, Number] as PropType<string | number | null>, default: '' },
  /** Suggestions: strings, or `{ value, label }`. Choosing one puts its value in the field. */
  options: { type: Array as PropType<unknown[]>, default: () => [] },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  allowClear: { type: Boolean, default: false },
  /** `true` keeps the suggestions that contain the typed text; a function decides; `false` shows them as given. */
  filterOption: { type: [Boolean, Function] as PropType<Filter>, default: true },
  /** With `filterOption` false: the text that `options` answer. While another text is typed, the suggestions are shown as disabled. */
  optionsFor: { type: String as PropType<string | null>, default: null },
  size: { type: String, default: 'base' },
  /** `error` or `warning`. Inside a form item, the item's state applies when this is empty. */
  status: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'change', 'search', 'select', 'clear', 'dropdownVisibleChange', 'focus', 'blur'])

const attrs = useAttrs()
const config = useIspaConfig()
const field = useFormField()
const id = useId()

const root = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const wanted = ref(false)
const active = ref(-1)
const text = ref(String(props.modelValue ?? ''))
watch(
  () => props.modelValue,
  (value) => {
    const next = String(value ?? '')
    if (next === text.value) return
    text.value = next
    // The value of the page wins over a text that is not finished.
    forget()
  },
)

const size = computed(() => controlSize(props.size))
const state = computed(() => props.status || field.status())
const off = computed(() => props.disabled || field.disabled())
const tone = computed(() => (off.value ? FIELD_TONE.default! : (FIELD_TONE[state.value] ?? FIELD_TONE.default!)))
const entries = computed(() => entriesFromData(props.options, {}))
const visible = computed<SelectEntry[]>(() => {
  const typed = text.value
  if (props.filterOption === false || typed === '') return entries.value
  if (typeof props.filterOption === 'function') return entries.value.filter((entry) => (props.filterOption as (i: string, o: Record<string, unknown>) => boolean)(typed, entry.raw))
  return entries.value.filter((entry) => plainText(entry.value).includes(plainText(typed)))
})
/** The last text of a `search` event: the text also changes by a choice, which asks for nothing. */
const asked = ref('')
const oldAnswer = computed(() => props.filterOption === false && isOldAnswer({ optionsFor: props.optionsFor, typed: text.value, asked: asked.value }))
const isOff = (entry: SelectEntry) => entry.disabled || oldAnswer.value
// The list shows only while there is something to suggest.
const isOpen = computed(() => wanted.value && visible.value.length > 0 && !off.value)

const listbox = createListbox({
  count: () => visible.value.length,
  isDisabled: (index) => !visible.value[index] || isOff(visible.value[index]),
  onSelect: (index) => choose(visible.value[index]!),
})
const stopListbox = listbox.subscribe((index) => {
  active.value = index
  void nextTick(() => index >= 0 && document.getElementById(optionId(index))?.scrollIntoView?.({ block: 'nearest' }))
})
const optionId = (index: number) => `${id}-option-${index}`

let stopAnchor: (() => void) | null = null
const onOutside = (event: Event) => {
  const target = event.target as Node
  if (!root.value?.contains(target) && !panel.value?.contains(target)) wanted.value = false
}
watch(isOpen, async (now) => {
  emit('dropdownVisibleChange', now)
  if (now) {
    document.addEventListener('pointerdown', onOutside, true)
    await nextTick()
    if (!panel.value || !root.value) return
    panel.value.style.minWidth = `${root.value.getBoundingClientRect().width}px`
    stopAnchor = anchorTo(root.value, panel.value, { placement: 'bottom-start', offset: 4 })
  } else {
    document.removeEventListener('pointerdown', onOutside, true)
    stopAnchor?.()
    stopAnchor = null
    listbox.reset()
  }
})
watch([visible, oldAnswer], () => listbox.setActive(-1))
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutside, true)
  stopAnchor?.()
  stopListbox()
  composition.forget()
})

function set(value: string) {
  text.value = value
  emit('update:modelValue', value)
  emit('change', value)
  field.onFieldChange()
}
function choose(entry: SelectEntry) {
  if (isOff(entry)) return
  forget()
  set(String(entry.value))
  emit('select', entry.value, entry.raw)
  // Focus first: taking the focus asks for the list, and the choice has just answered it.
  input.value?.focus()
  wanted.value = false
}
// The value is always the text that is shown, so a submit sends no older one. While an input method composes, only the search waits, for the end or a
// pause: the text is not finished. This is the text before.
const composition = createComposition()
let untold: string | null = null
function forget() {
  untold = null
  composition.forget()
}
function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  const holds = composition.holds(event)
  // Firefox sends the text once more after a composition.
  if (value === text.value && (untold === null || holds)) return
  // The active suggestion belongs to the text before. Suggestions of a server are still the same now.
  listbox.setActive(-1)
  asked.value = value
  wanted.value = true
  const before = untold ?? text.value
  forget()
  if (holds) untold = before
  if (value !== text.value) set(value)
  // The composition was dropped, or went back to the text of the last search.
  if (value === before) return
  if (holds) composition.paused(() => tell(value))
  else tell(value)
}
function tell(value: string) {
  forget()
  emit('search', value)
}
function onCompositionEnd(event: Event) {
  composition.end()
  onInput(event)
}
function onKeydown(event: KeyboardEvent) {
  if (isImeKey(event)) return
  if (event.key === 'Escape' && isOpen.value) {
    event.preventDefault()
    event.stopPropagation()
    wanted.value = false
    return
  }
  if (event.key === 'Tab') return void (wanted.value = false)
  if (!isOpen.value) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') wanted.value = true
    return
  }
  // Enter with no suggestion active belongs to the form around the field.
  if (event.key === 'Enter' && active.value < 0) return
  // Home, End and the page keys move the caret here: only the arrows and Enter drive the list.
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter') listbox.onKeydown(event)
}
function onFocus(event: FocusEvent) {
  wanted.value = true
  emit('focus', event)
}
function onBlur(event: FocusEvent) {
  // Left without an end: the text counts as it is.
  if (composition.end()) onInput(event)
  wanted.value = false
  emit('blur', event)
  field.onFieldBlur()
}
function clear() {
  forget()
  set('')
  emit('clear')
  input.value?.focus()
}

const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style as never }))
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

defineExpose({ focus: () => input.value?.focus(), blur: () => input.value?.blur(), input })
</script>

<template>
  <span
    ref="root"
    class="i-auto-complete relative inline-flex min-w-0 align-middle"
    :class="[CONTROL_HEIGHT[size], FIELD_TEXT[size], fieldWidth(rootAttrs.class, 'w-full'), 'pointer-coarse:text-base', rootAttrs.class]"
    :style="rootAttrs.style"
    :data-size="size"
  >
    <span class="flex min-w-0 flex-1 items-center gap-1.5" :class="[FIELD_BOX, FIELD_RADIUS[size], FIELD_PADDING[size], tone, off ? FIELD_DISABLED : null]" data-part="field" data-focus-ring>
      <input
        :id="field.id()"
        ref="input"
        class="h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed"
        :class="NATIVE_CONTROL_RESET"
        v-bind="inputAttrs"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        :aria-expanded="isOpen ? 'true' : 'false'"
        :aria-controls="`${id}-list`"
        :aria-activedescendant="isOpen && active >= 0 ? optionId(active) : undefined"
        :aria-invalid="state === 'error' ? 'true' : undefined"
        :aria-required="($attrs['aria-required'] as 'true' | 'false' | undefined) ?? field.required()"
        :aria-describedby="field.describedBy(attrs['aria-describedby'])"
        :value="text"
        :placeholder="placeholder || undefined"
        :disabled="off"
        @input="onInput"
        @compositionstart="composition.start"
        @compositionend="onCompositionEnd"
        @keydown="onKeydown"
        @focus="onFocus"
        @blur="onBlur"
      />
      <button
        v-if="allowClear && text !== '' && !off"
        type="button"
        tabindex="-1"
        class="relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-faint before:absolute before:-inset-1 pointer-coarse:before:-inset-3.5 hover:text-ink-muted"
        :aria-label="config.t('ispa.select.clear', 'Clear')"
        data-part="clear"
        @mousedown.prevent
        @click="clear"
      >
        <svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path :d="CLOSE_ICON" /></svg>
      </button>
    </span>
    <Teleport v-if="onPage" :to="floatTarget(root)">
      <div
        v-if="isOpen"
        :id="`${id}-list`"
        ref="panel"
        class="i-select-list fixed top-0 left-0 z-(--z-tip) max-h-64 animate-fade-in overflow-y-auto not-data-placement:invisible rounded-lg bg-surface p-1 text-sm text-ink shadow-lg inset-ring inset-ring-border"
        :class="[PANEL_POP, GLASS]"
        role="listbox"
        :aria-label="(attrs['aria-label'] as string | undefined) ?? (placeholder || undefined)"
        @mousedown.prevent
      >
        <div
          v-for="(entry, index) in visible"
          :id="optionId(index)"
          :key="String(entry.value)"
          class="flex h-8 cursor-pointer items-center rounded-md px-3"
          :class="[isOff(entry) ? 'cursor-not-allowed text-ink-faint' : null, index === active && !isOff(entry) ? 'bg-surface-sunken inset-ring-2 inset-ring-focus' : null, index < STAGGER_LIMIT ? OPTION_STAGGER : null]"
          :style="index < STAGGER_LIMIT ? { '--i': index } : undefined"
          role="option"
          :aria-selected="index === active ? 'true' : 'false'"
          :aria-disabled="isOff(entry) ? 'true' : undefined"
          @mousemove="listbox.setActive(index)"
          @click="choose(entry)"
        >
          <span class="truncate">{{ entry.label }}</span>
        </div>
      </div>
    </Teleport>
  </span>
</template>
