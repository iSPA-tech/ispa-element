<!--
  What it does: Field that chooses a time of day with hour, minute and second columns, a 12 or 24 hour clock and steps.
  How to use it: props modelValue, valueFormat, format, use12Hours, hourStep, minuteStep, secondStep, allowClear, placeholder, disabled, size, status; slots suffixIcon; events update:modelValue, change, openChange, ok, focus, blur.
  Footprint: fluid, min-width 144px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: none.
  Docs: https://element.ispa.tech/components/time-picker
-->
<script setup lang="ts">
import { formatDate, parseDate, pickerRecipe, recipeClasses, timePickerRecipe } from '@ispa-tech/element-core'
import { computed, nextTick, ref, watch, type PropType } from 'vue'
import { NATIVE_CONTROL_RESET } from '../control-size'
import { readDate, toStep, writeDate } from '../pickers/date-value'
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

const { field, locale, t, ready, rootAttrs, inputAttrs, rejected } = usePickerBase(() => null)

const committed = computed(() => readDate(props.modelValue, props.valueFormat, props.format))
const input = ref<HTMLInputElement | null>(null)
const panel = ref<InstanceType<typeof TimePanel> | null>(null)
const isOpen = ref(false)
const text = ref('')
const draft = ref<Date | null>(null)
const show = (d: Date | null) => (d ? formatDate(d, props.format, locale.value) : '')
// Typed text that was not taken stays in the field, with the reason, until it is edited or the value changes.
const problem = ref('')
const off = computed(() => props.disabled || field.disabled())
watch(
  [committed, () => props.format, locale],
  ([now], [before]) => {
    if (now?.getTime() !== before?.getTime()) problem.value = ''
    if (!problem.value) text.value = show(now)
  },
  { immediate: true },
)

function setOpen(next: boolean) {
  if (next === isOpen.value || (next && off.value)) return
  isOpen.value = next
  if (next) draft.value = committed.value
  emit('openChange', next)
}
const close = () => {
  setOpen(false)
  void nextTick(() => input.value?.focus())
}
// Escape and a press outside drop the draft and the typed text.
function cancel() {
  problem.value = ''
  draft.value = committed.value
  text.value = show(committed.value)
}
const escape = () => {
  cancel()
  close()
}
// Tab keeps a time that was chosen and not yet confirmed.
function dismiss(reason?: 'outside' | 'tab') {
  if (reason === 'outside') cancel()
  const date = draft.value
  if (isOpen.value && !changedText() && date && date.getTime() !== committed.value?.getTime()) commit(date)
  setOpen(false)
}
const leave = () => {
  dismiss('tab')
  input.value?.focus()
}
function commit(date: Date | null) {
  problem.value = ''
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
    if (!date) return void (problem.value = rejected(null, props.format, 'timepicker'))
    problem.value = ''
    if (date.getTime() !== committed.value?.getTime()) commit(date)
  }
  void nextTick(() => (text.value = show(committed.value)))
}
const now = () => (draft.value = toStep(new Date(), props, props.use12Hours || /a/i.test(props.format)))
const changedText = () => text.value.trim() !== show(committed.value)
function onKeydown(event: KeyboardEvent) {
  if (off.value || event.isComposing) return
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
const look = recipeClasses(timePickerRecipe).parts
const inputClass = recipeClasses(pickerRecipe).parts.input
const WIDTH = recipeClasses(timePickerRecipe, { sized: true }).root
defineExpose({ focus: () => input.value?.focus(), blur: () => input.value?.blur(), open: () => setOpen(true), close: () => setOpen(false), input })
</script>

<template>
  <PickerShell
    :open="isOpen"
    :size="size"
    :status="problem ? 'error' : state"
    :error-text="problem"
    :disabled="off"
    :page-class="rootAttrs.class"
    :class="rootAttrs.class"
    :style="rootAttrs.style"
    :width="WIDTH"
    icon="clock"
    :can-clear="allowClear && committed !== null && !off"
    :clear-label="t('ispa.timepicker.clear', 'Clear')"
    :panel-label="t('ispa.timepicker.panel', 'Time')"
    @update:open="(_, reason) => dismiss(reason)"
    @clear="clear"
    @escape="escape"
    @leave="leave"
  >
    <template #default="{ panelId, errorId }">
      <input
        :id="field.id()"
        ref="input"
        :class="[inputClass, NATIVE_CONTROL_RESET]"
        v-bind="inputAttrs"
        v-model="text"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-haspopup="dialog"
        :aria-expanded="isOpen ? 'true' : 'false'"
        :aria-controls="panelId"
        :aria-invalid="problem || state === 'error' ? 'true' : undefined"
        :aria-describedby="problem ? field.describedBy($attrs['aria-describedby'], errorId) : inputAttrs['aria-describedby']"
        :placeholder="placeholder"
        :disabled="off"
        data-part="input"
        @input="problem = ''"
        @click="setOpen(true)"
        @keydown="onKeydown"
        @focus="emit('focus', $event)"
        @blur="onBlur"
      />
    </template>
    <template v-if="$slots.suffixIcon" #suffix><slot name="suffixIcon" /></template>
    <template #panel>
      <div v-if="ready" :class="look.body">
        <TimePanel ref="panel" :value="draft" :format="format" :use12-hours="use12Hours" :hour-step="hourStep" :minute-step="minuteStep" :second-step="secondStep" @change="draft = $event" />
        <div :class="look.footer" data-part="footer">
          <button type="button" :class="look.now" data-part="now" @click="now">{{ t('ispa.timepicker.now', 'Now') }}</button>
          <button type="button" :class="look.ok" :disabled="!draft" data-part="ok" @click="confirm">{{ t('ispa.datepicker.ok', 'OK') }}</button>
        </div>
      </div>
    </template>
  </PickerShell>
</template>
