<!--
  What it does: Field that chooses a day, week, month, quarter or year from a calendar, with typing, presets and an optional time.
  How to use it: props modelValue, valueFormat, format, inputFormats, picker, disabledDate, showTime, allowClear, placeholder, presets, disabled, size, status; slots suffixIcon; events update:modelValue, change, openChange, ok, focus, blur, textError.
  Footprint: fluid, min-width 192px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: none.
  Docs: https://element.ispa.tech/components/date-picker
-->
<script setup lang="ts">
import { addDays, datePickerRecipe, formatDate, pickerRecipe, recipeClasses, startOfDay, type Picker, isImeKey } from '@ispa-tech/element-core'
import { computed, nextTick, ref, watch, type PropType } from 'vue'
import { NATIVE_CONTROL_RESET } from '../control-size'
import CalendarPanel from '../pickers/calendar-panel.vue'
import { readDate, toStep, writeDate } from '../pickers/date-value'
import PickerShell from '../pickers/picker-shell.vue'
import { usePickerBase } from '../pickers/use-date-field'
import { useHeldText } from '../pickers/use-held-text'
import TimePanel from '../pickers/time-panel.vue'

// class and style go to the root; every other attribute goes to the input.
defineOptions({ name: 'IDatePicker', inheritAttrs: false })

type TimeConfig = { format?: string; use12Hours?: boolean; hourStep?: number; minuteStep?: number; secondStep?: number }
type Preset = { label: string; value: unknown }

const props = defineProps({
  modelValue: { type: [String, Number, Object] as PropType<string | number | object | null>, default: null },
  valueFormat: { type: String, default: '' },
  format: { type: String, default: '' },
  inputFormats: { type: Array as PropType<string[]>, default: () => [] },
  picker: { type: String as PropType<Picker>, default: 'date' },
  disabledDate: { type: Function as PropType<((current: any) => boolean) | null>, default: null },
  showTime: { type: [Boolean, Object] as PropType<boolean | TimeConfig>, default: false },
  allowClear: { type: Boolean, default: true },
  placeholder: { type: String, default: '' },
  presets: { type: Array as PropType<Preset[]>, default: () => [] },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: 'base' },
  status: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'change', 'openChange', 'ok', 'focus', 'blur', 'textError'])

const { field, locale, weekStart, t, ready, rootAttrs, inputAttrs, blocked, parse } = usePickerBase(() => props.disabledDate)

const timeConfig = computed(() => (props.showTime && props.picker === 'date' ? { format: 'HH:mm:ss', use12Hours: false, hourStep: 1, minuteStep: 1, secondStep: 1, ...(typeof props.showTime === 'object' ? props.showTime : {}) } : null))
const DEFAULT_FORMAT: Record<string, string> = { date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY' }
const displayFormat = computed(() => props.format || (timeConfig.value ? `YYYY-MM-DD ${timeConfig.value.format}` : (DEFAULT_FORMAT[props.picker] ?? DEFAULT_FORMAT.date!)))
const committed = computed(() => readDate(props.modelValue, props.valueFormat, displayFormat.value, locale.value))

const input = ref<HTMLInputElement | null>(null)
const calendar = ref<InstanceType<typeof CalendarPanel> | null>(null)
const isOpen = ref(false)
const text = ref('')
const show = (d: Date | null) => (d ? formatDate(d, displayFormat.value, locale.value) : '')
const draft = ref<Date | null>(null)
const viewDate = ref(startOfDay(new Date()))
// Typed text that was not taken stays in the field, with the reason, until it is edited or the value changes.
const problem = ref('')
const off = computed(() => props.disabled || field.disabled())
watch(
  // The time and not the object: a page that makes the value anew at each render would take the text from under the person who types.
  [() => committed.value?.getTime(), displayFormat, locale],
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
  if (next) {
    draft.value = committed.value
    viewDate.value = committed.value ? new Date(committed.value) : startOfDay(new Date())
  }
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
const chosen = () => isOpen.value && !!timeConfig.value && taken === null && !!draft.value && draft.value.getTime() !== committed.value?.getTime()
/** A form asks for the value, or the person goes on to something else: typed text is read, or else the choice in the panel is the value. */
function submit() {
  if (unread()) return readText()
  if (!chosen()) return
  take(draft.value!)
}
/** What was chosen becomes the value, or stays in the field with the reason. False when it is refused. */
function take(date: Date): boolean {
  if (date.getTime() !== committed.value?.getTime() && blocked(date)) {
    text.value = show(date)
    problem.value = t('ispa.datepicker.blocked', 'This date is not available')
    return false
  }
  commit(date)
  return true
}
// Tab, or a press anywhere outside, leaves the control: a choice that was not confirmed is taken, or refused.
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
  const value = writeDate(date, props.modelValue, props.valueFormat, displayFormat.value, locale.value)
  emit('update:modelValue', value)
  emit('change', value, show(date))
  field.onFieldChange()
}
const withTime = (day: Date, from: Date | null) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), from?.getHours() ?? 0, from?.getMinutes() ?? 0, from?.getSeconds() ?? 0)

/** A choice that waits for OK. It takes the place of text that was typed before it. */
function choose(date: Date) {
  cancel()
  draft.value = date
}
function pick(date: Date) {
  if (props.picker === 'week') date = addDays(date, -((date.getDay() - weekStart.value + 7) % 7))
  viewDate.value = date
  if (timeConfig.value) {
    choose(withTime(date, draft.value ?? committed.value))
    return
  }
  commit(props.picker === 'date' ? withTime(date, committed.value) : date)
  close()
}
function confirm() {
  // Text that was typed after the last choice is what OK confirms.
  if (unread()) {
    readText()
    if (problem.value) return
    if (draft.value) emit('ok', draft.value)
    return close()
  }
  const date = draft.value ?? committed.value
  if (!date || !take(date)) return
  emit('ok', date)
  close()
}
function now() {
  const time = timeConfig.value
  const date = time ? toStep(new Date(), time, time.use12Hours || /a/i.test(time.format)) : new Date()
  if (blocked(date)) return
  if (time) choose(date)
  else pick(date)
}
function usePreset(preset: Preset) {
  const date = readDate(preset.value, props.valueFormat, displayFormat.value, locale.value)
  if (!date) return
  commit(date)
  close()
}

// Typing: Enter and leaving the field read the text; what does not fit stays, marked as invalid.
function readText() {
  const raw = text.value.trim()
  // Emptied text clears the value (the keyboard and touch way to clear); without allowClear it goes back.
  if (raw === '') return props.allowClear && committed.value ? commit(null) : cancel()
  const date = parse(raw, displayFormat.value, committed.value, 'datepicker', props.picker === 'week' ? [] : props.inputFormats)
  if (typeof date === 'string') return void (problem.value = date)
  if (date.getTime() !== committed.value?.getTime()) return commit(date)
  problem.value = ''
  text.value = show(date)
}
function onKeydown(event: KeyboardEvent) {
  if (off.value || isImeKey(event)) return
  if (event.key === 'ArrowDown' && !event.altKey) {
    event.preventDefault()
    setOpen(true)
    void nextTick().then(() => calendar.value?.focus())
  } else if (event.key === 'Enter') {
    event.preventDefault()
    if (unread()) readText()
    else if (chosen()) {
      submit()
      if (!problem.value) setOpen(false)
    } else setOpen(!isOpen.value)
  } else if (event.key === 'Escape' && !isOpen.value && unread()) {
    // With the panel closed: only the text goes back, and a dialog around the field stays open.
    event.preventDefault()
    event.stopPropagation()
    cancel()
  }
}
function onBlur(event: FocusEvent) {
  const panel = (event.relatedTarget as HTMLElement | null)?.closest('.i-picker-panel')
  if (panel) return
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
const placeholder = computed(() => props.placeholder || t('ispa.datepicker.placeholder', 'Select date'))
const shownTime = computed(() => draft.value ?? committed.value)
const selected = computed(() => (timeConfig.value ? draft.value : committed.value))
const look = recipeClasses(datePickerRecipe).parts
const inputClass = recipeClasses(pickerRecipe).parts.input
const width = recipeClasses(datePickerRecipe, { sized: true }).root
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
    :width="width"
    :can-clear="allowClear && committed !== null && !off"
    :clear-label="t('ispa.datepicker.clear', 'Clear')"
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
        <div v-if="presets.length" :class="look.presets" role="group" :aria-label="t('ispa.datepicker.presets', 'Presets')" data-part="presets">
          <button v-for="preset in presets" :key="preset.label" type="button" :class="look.preset" data-part="preset" @click="usePreset(preset)">{{ preset.label }}</button>
        </div>
        <div :class="look.main">
          <div :class="look.panels">
            <CalendarPanel
              ref="calendar"
              v-model:view-date="viewDate"
              :picker="picker"
              :selected="selected"
              :disabled-date="disabledDate ? blocked : null"
              :locale="locale"
              :week-start="weekStart"
              @pick="pick"
            />
            <TimePanel
              v-if="timeConfig"
              :value="shownTime"
              :format="timeConfig.format!"
              :use12-hours="timeConfig.use12Hours"
              :hour-step="timeConfig.hourStep"
              :minute-step="timeConfig.minuteStep"
              :second-step="timeConfig.secondStep"
              @change="choose($event)"
            />
          </div>
          <div v-if="picker === 'date'" :class="look.footer" data-part="footer">
            <button type="button" :class="look.today" data-part="today" @click="now">{{ timeConfig ? t('ispa.timepicker.now', 'Now') : t('ispa.datepicker.today', 'Today') }}</button>
            <button v-if="timeConfig" type="button" :class="look.ok" :disabled="!(draft ?? committed)" data-part="ok" @click="confirm">{{ t('ispa.datepicker.ok', 'OK') }}</button>
          </div>
        </div>
      </div>
    </template>
  </PickerShell>
</template>
