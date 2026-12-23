<!--
  What it does: Field that chooses a time of day with hour, minute and second columns, a 12 or 24 hour clock and steps.
  How to use it: props modelValue, valueFormat, format, use12Hours, hourStep, minuteStep, secondStep, allowClear, placeholder, disabled, size, status; slots suffixIcon; events update:modelValue, change, openChange, ok, focus, blur.
  Footprint: fluid, min-width 144px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: none.
  Docs: https://element.ispa.io/components/time-picker
-->
<script setup lang="ts">
import { formatDate, parseDate } from '@ispa-tech/element-core'
import { computed, nextTick, ref, watch, type PropType } from 'vue'
import { NATIVE_CONTROL_RESET } from '../control-size'
import { readDate, writeDate } from '../pickers/date-value'
import PickerShell from '../pickers/picker-shell.vue'
import TimePanel from '../pickers/time-panel.vue'
import { usePickerBase } from '../pickers/use-date-field'

// class and style go to the root; every other attribute goes to the input.
defineOptions({ name: 'ITimePicker', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: [String, Number, Object] as PropType<string | number | object | null>, default: null },
  valueFormat: { type: String, default: '' },
  format: { type: String, default: 'HH:mm:ss' },
  use12Hours: { type: Boolean, default: false },
  hourStep: { type: Number, default: 1 },
  minuteStep: { type: Number, default: 1 },
  secondStep: { type: Number, default: 1 },
  allowClear: { type: Boolean, default: true },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: 'base' },
  status: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'change', 'openChange', 'ok', 'focus', 'blur'])

const { field, locale, t, ready, rootAttrs, inputAttrs } = usePickerBase(() => null)

const committed = computed(() => readDate(props.modelValue, props.valueFormat, props.format))
const input = ref<HTMLInputElement | null>(null)
const panel = ref<InstanceType<typeof TimePanel> | null>(null)
const isOpen = ref(false)
const text = ref('')
const draft = ref<Date | null>(null)
const show = (d: Date | null) => (d ? formatDate(d, props.format, locale.value) : '')
watch([committed, () => props.format, locale], () => (text.value = show(committed.value)), { immediate: true })

function setOpen(next: boolean) {
  if (next === isOpen.value || (next && props.disabled)) return
  isOpen.value = next
  if (next) draft.value = committed.value
  emit('openChange', next)
}
const close = () => {
  setOpen(false)
  void nextTick(() => input.value?.focus())
}
const leave = () => {
  setOpen(false)
  input.value?.focus()
}
function commit(date: Date | null) {
  draft.value = date // text read while the panel is open: OK must not bring the old draft back
  const value = writeDate(date, props.modelValue, props.valueFormat, props.format, locale.value)
  emit('update:modelValue', value)
  emit('change', value, show(date))
  field.onFieldChange()
}
function confirm() {
  if (!draft.value) return
  commit(draft.value)
  emit('ok', draft.value)
  close()
}

function readText() {
  const raw = text.value.trim()
  // Emptied text clears the value; without allowClear it goes back.
  if (raw === '') {
    if (props.allowClear) commit(null)
  } else {
    const date = parseDate(raw, props.format)
    if (date && date.getTime() !== committed.value?.getTime()) commit(date)
  }
  void nextTick(() => (text.value = show(committed.value)))
}
const changedText = () => text.value.trim() !== show(committed.value)
function onKeydown(event: KeyboardEvent) {
  if (props.disabled || event.isComposing) return
  if (event.key === 'ArrowDown' && !event.altKey) {
    event.preventDefault()
    setOpen(true)
    void nextTick().then(() => panel.value?.focus())
  } else if (event.key === 'Enter') {
    event.preventDefault()
    if (changedText()) readText()
    else setOpen(!isOpen.value)
  }
}
function onBlur(event: FocusEvent) {
  if ((event.relatedTarget as HTMLElement | null)?.closest('.i-picker-panel')) return
  if (!isOpen.value && changedText()) readText()
  emit('blur', event)
  field.onFieldBlur()
}
function clear() {
  commit(null)
  setOpen(false)
}

const state = computed(() => props.status || field.status())
const placeholder = computed(() => props.placeholder || t('ispa.timepicker.placeholder', 'Select time'))
const BUTTON = 'min-h-7 cursor-pointer rounded-md px-2 text-sm outline-none focus-visible:outline-2 focus-visible:outline-focus'
defineExpose({ focus: () => input.value?.focus(), blur: () => input.value?.blur(), open: () => setOpen(true), close: () => setOpen(false), input })
</script>

<template>
  <PickerShell
    :open="isOpen"
    :size="size"
    :status="state"
    :disabled="disabled"
    :page-class="rootAttrs.class"
    :class="rootAttrs.class"
    :style="rootAttrs.style"
    width="w-36"
    icon="clock"
    :can-clear="allowClear && committed !== null && !disabled"
    :clear-label="t('ispa.timepicker.clear', 'Clear')"
    :panel-label="t('ispa.timepicker.panel', 'Time')"
    @update:open="setOpen"
    @clear="clear"
    @escape="close"
    @leave="leave"
  >
    <template #default="{ panelId }">
      <input
        :id="field.id()"
        ref="input"
        class="h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed"
        :class="NATIVE_CONTROL_RESET"
        v-bind="inputAttrs"
        v-model="text"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-haspopup="dialog"
        :aria-expanded="isOpen ? 'true' : 'false'"
        :aria-controls="panelId"
        :aria-invalid="state === 'error' ? 'true' : undefined"
        :placeholder="placeholder"
        :disabled="disabled"
        data-part="input"
        @click="setOpen(true)"
        @keydown="onKeydown"
        @focus="emit('focus', $event)"
        @blur="onBlur"
      />
    </template>
    <template v-if="$slots.suffixIcon" #suffix><slot name="suffixIcon" /></template>
    <template #panel>
      <div v-if="ready" class="flex flex-col">
        <TimePanel ref="panel" :value="draft" :format="format" :use12-hours="use12Hours" :hour-step="hourStep" :minute-step="minuteStep" :second-step="secondStep" @change="draft = $event" />
        <div class="mt-2 flex items-center justify-between border-t border-border pt-2" data-part="footer">
          <button type="button" :class="[BUTTON, 'text-primary-ink hover:bg-primary-soft']" data-part="now" @click="draft = new Date()">{{ t('ispa.timepicker.now', 'Now') }}</button>
          <button type="button" :class="[BUTTON, 'bg-primary text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50']" :disabled="!draft" data-part="ok" @click="confirm">{{ t('ispa.datepicker.ok', 'OK') }}</button>
        </div>
      </div>
    </template>
  </PickerShell>
</template>
