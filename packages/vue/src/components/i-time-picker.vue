<!--
  What it does: Field that chooses a time of day with hour, minute and second columns, a 12 or 24 hour clock and steps.
  How to use it: props modelValue, valueFormat, format, use12Hours, hourStep, minuteStep, secondStep, allowClear, placeholder, disabled, size, status; slots suffixIcon; events update:modelValue, change, openChange, ok, focus, blur, textError.
  Footprint: fluid, min-width 144px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: none.
  Docs: https://element.ispa.tech/components/time-picker
-->
<script setup lang="ts">
import { formatDate, pickerRecipe, recipeClasses, timePickerRecipe, isImeKey } from '@ispa-tech/element-core'
import { computed, nextTick, ref, watch, type PropType } from 'vue'
import { NATIVE_CONTROL_RESET } from '../control-size'
import { dayOfText, readDate, toStep, writeDate } from '../pickers/date-value'
import PickerShell from '../pickers/picker-shell.vue'
import TimePanel from '../pickers/time-panel.vue'
import { usePickerBase } from '../pickers/use-date-field'
import { useHeldText } from '../pickers/use-held-text'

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
const emit = defineEmits(['update:modelValue', 'change', 'openChange', 'ok', 'focus', 'blur', 'textError'])

const { field, locale, t, ready, rootAttrs, inputAttrs, parse } = usePickerBase(() => null)

const day = computed(() => dayOfText(props.modelValue, props.valueFormat, props.format))
const committed = computed(() => readDate(props.modelValue, props.valueFormat, props.format, locale.value, day.value))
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
  // The time and not the object: a page that makes the value anew at each render would take the text from under the person who types.
  [() => committed.value?.getTime(), () => props.format, locale],
  ([now], [before]) => {
    if (now !== before) problem.value = ''
    if (!problem.value) text.value = show(committed.value)
  },
  { immediate: true },
)

// The text of a value that was just committed: the page answers with the new value on the next tick.
let taken: string | null = null
/** The field holds text that is not the value: it was not read yet, or it was refused. */
const unread = () => text.value.trim() !== show(committed.value) && text.value.trim() !== taken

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
// Escape drops the draft and the typed text.
function cancel() {
  problem.value = ''
  draft.value = committed.value
  text.value = show(committed.value)
}
const escape = () => {
  cancel()
  close()
}
/** The open panel holds a choice that waits for OK. */
const chosen = () => isOpen.value && taken === null && !!draft.value && draft.value.getTime() !== committed.value?.getTime()
/** A form asks for the value, or the person goes on to something else: typed text is read, or else the choice in the panel is the value. */
function submit() {
  if (unread()) readText()
  else if (chosen()) commit(draft.value)
}
// Tab, or a press anywhere outside, leaves the control: a choice that was not confirmed is taken.
function dismiss() {
  submit()
  setOpen(false)
}
const leave = () => {
  dismiss()
  input.value?.focus()
}
function commit(date: Date | null) {
  problem.value = ''
  draft.value = date // text read while the panel is open: OK must not bring the old draft back
  text.value = taken = show(date)
  void nextTick(() => {
    taken = null
    if (!problem.value) text.value = show(committed.value)
  })
  const value = writeDate(date, props.modelValue, props.valueFormat, props.format, locale.value)
  emit('update:modelValue', value)
  emit('change', value, show(date))
  field.onFieldChange()
}
/** A choice that waits for OK. It takes the place of text that was typed before it. */
function choose(date: Date) {
  cancel()
  draft.value = date
}
function confirm() {
  // Text that was typed after the last choice is what OK confirms.
  if (unread()) {
    readText()
    if (problem.value) return
    if (draft.value) emit('ok', draft.value)
    return close()
  }
  if (!draft.value) return
  commit(draft.value)
  emit('ok', draft.value)
  close()
}

function readText() {
  const raw = text.value.trim()
  // Emptied text clears the value; without allowClear it goes back.
  if (raw === '') return props.allowClear && committed.value ? commit(null) : cancel()
  const date = parse(raw, props.format, committed.value ?? day.value, 'timepicker')
  if (typeof date === 'string') return void (problem.value = date)
  if (date.getTime() !== committed.value?.getTime()) return commit(date)
  problem.value = ''
  text.value = show(date)
}
function now() {
  const at = new Date()
  const on = day.value ?? at
  choose(toStep(new Date(on.getFullYear(), on.getMonth(), on.getDate(), at.getHours(), at.getMinutes(), at.getSeconds()), props, props.use12Hours || /a/i.test(props.format)))
}
function onKeydown(event: KeyboardEvent) {
  if (off.value || isImeKey(event)) return
  if (event.key === 'ArrowDown' && !event.altKey) {
    event.preventDefault()
    setOpen(true)
    void nextTick().then(() => panel.value?.focus())
  } else if (event.key === 'Enter') {
    event.preventDefault()
    if (unread()) readText()
    else {
      const open = !isOpen.value
      submit()
      setOpen(open)
    }
  } else if (event.key === 'Escape' && !isOpen.value && unread()) {
    // With the panel closed: only the text goes back, and a dialog around the field stays open.
    event.preventDefault()
    event.stopPropagation()
    cancel()
  }
}
function onBlur(event: FocusEvent) {
  if ((event.relatedTarget as HTMLElement | null)?.closest('.i-picker-panel')) return
  if (!isOpen.value && unread()) readText()
  emit('blur', event)
  field.onFieldBlur()
}
function clear() {
  commit(null)
  setOpen(false)
}

useHeldText({
  inputs: () => [input.value],
  problems: () => [problem.value],
  unread: () => unread() || chosen(),
  settle: submit,
  cancel,
  hush: () => (problem.value = ''),
  texts: () => [text.value],
  off: () => props.disabled,
  report: (message) => emit('textError', message),
})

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
    @update:open="dismiss"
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
        <TimePanel ref="panel" :value="draft" :day="day" :format="format" :use12-hours="use12Hours" :hour-step="hourStep" :minute-step="minuteStep" :second-step="secondStep" @change="choose($event)" />
        <div :class="look.footer" data-part="footer">
          <button type="button" :class="look.now" data-part="now" @click="now">{{ t('ispa.timepicker.now', 'Now') }}</button>
          <button type="button" :class="look.ok" :disabled="!draft" data-part="ok" @click="confirm">{{ t('ispa.datepicker.ok', 'OK') }}</button>
        </div>
      </div>
    </template>
  </PickerShell>
</template>
