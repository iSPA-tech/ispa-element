<!--
  What it does: Field that chooses a day, week, month, quarter or year from a calendar, with typing, presets and an optional time.
  How to use it: props modelValue, valueFormat, format, picker, disabledDate, showTime, allowClear, placeholder, presets, disabled, size, status; slots suffixIcon; events update:modelValue, change, openChange, ok, focus, blur.
  Footprint: fluid, min-width 192px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: none.
  Docs: https://element.ispa.tech/components/date-picker
-->
<script setup lang="ts">
import { addDays, datePickerRecipe, formatDate, parseDate, pickerRecipe, recipeClasses, startOfDay, type Picker } from '@ispa-tech/element-core'
import { computed, nextTick, ref, watch, type PropType } from 'vue'
import { NATIVE_CONTROL_RESET } from '../control-size'
import CalendarPanel from '../pickers/calendar-panel.vue'
import { readDate, toStep, writeDate } from '../pickers/date-value'
import PickerShell from '../pickers/picker-shell.vue'
import { usePickerBase } from '../pickers/use-date-field'
import TimePanel from '../pickers/time-panel.vue'

// class and style go to the root; every other attribute goes to the input.
defineOptions({ name: 'IDatePicker', inheritAttrs: false })

type TimeConfig = { format?: string; use12Hours?: boolean; hourStep?: number; minuteStep?: number; secondStep?: number }
type Preset = { label: string; value: unknown }

const props = defineProps({
  modelValue: { type: [String, Number, Object] as PropType<string | number | object | null>, default: null },
  valueFormat: { type: String, default: '' },
  format: { type: String, default: '' },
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
const emit = defineEmits(['update:modelValue', 'change', 'openChange', 'ok', 'focus', 'blur'])

const { field, locale, weekStart, t, ready, rootAttrs, inputAttrs, blocked, rejected } = usePickerBase(() => props.disabledDate)

const timeConfig = computed(() => (props.showTime && props.picker === 'date' ? { format: 'HH:mm:ss', use12Hours: false, hourStep: 1, minuteStep: 1, secondStep: 1, ...(typeof props.showTime === 'object' ? props.showTime : {}) } : null))
const DEFAULT_FORMAT: Record<string, string> = { date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY' }
const displayFormat = computed(() => props.format || (timeConfig.value ? `YYYY-MM-DD ${timeConfig.value.format}` : (DEFAULT_FORMAT[props.picker] ?? DEFAULT_FORMAT.date!)))
const committed = computed(() => readDate(props.modelValue, props.valueFormat, displayFormat.value))

const input = ref<HTMLInputElement | null>(null)
const calendar = ref<InstanceType<typeof CalendarPanel> | null>(null)
const isOpen = ref(false)
const text = ref('')
const draft = ref<Date | null>(null)
const viewDate = ref(startOfDay(new Date()))
// Typed text that was not taken stays in the field, with the reason, until it is edited or the value changes.
const problem = ref('')
const off = computed(() => props.disabled || field.disabled())
watch(
  [committed, displayFormat, locale],
  ([now], [before]) => {
    if (now?.getTime() !== before?.getTime()) problem.value = ''
    if (!problem.value) text.value = now ? formatDate(now, displayFormat.value, locale.value) : ''
  },
  { immediate: true },
)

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
// Escape and a press outside drop the draft and the typed text.
function cancel() {
  problem.value = ''
  draft.value = committed.value
  text.value = committed.value ? formatDate(committed.value, displayFormat.value, locale.value) : ''
}
const escape = () => {
  cancel()
  close()
}
// Tab keeps a time that was chosen and not yet confirmed.
function dismiss(reason?: 'outside' | 'tab') {
  if (reason === 'outside') cancel()
  const date = draft.value
  const untyped = text.value === (committed.value ? formatDate(committed.value, displayFormat.value, locale.value) : '')
  if (isOpen.value && timeConfig.value && untyped && date && date.getTime() !== committed.value?.getTime() && !blocked(date)) commit(date)
  setOpen(false)
}
const leave = () => {
  dismiss('tab')
  input.value?.focus()
}

function commit(date: Date | null) {
  problem.value = ''
  draft.value = date // text read while the panel is open: OK must not bring the old draft back
  const value = writeDate(date, props.modelValue, props.valueFormat, displayFormat.value, locale.value)
  emit('update:modelValue', value)
  emit('change', value, date ? formatDate(date, displayFormat.value, locale.value) : '')
  field.onFieldChange()
}
const withTime = (day: Date, from: Date | null) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), from?.getHours() ?? 0, from?.getMinutes() ?? 0, from?.getSeconds() ?? 0)

function pick(date: Date) {
  if (props.picker === 'week') date = addDays(date, -((date.getDay() - weekStart.value + 7) % 7))
  viewDate.value = date
  if (timeConfig.value) {
    draft.value = withTime(date, draft.value ?? committed.value)
    return
  }
  commit(props.picker === 'date' ? withTime(date, committed.value) : date)
  close()
}
function confirm() {
  const date = draft.value ?? committed.value
  if (!date) return
  commit(date)
  emit('ok', date)
  close()
}
function now() {
  const time = timeConfig.value
  const date = time ? toStep(new Date(), time, time.use12Hours || /a/i.test(time.format)) : new Date()
  if (blocked(date)) return
  if (time) draft.value = date
  else pick(date)
}
function usePreset(preset: Preset) {
  const date = readDate(preset.value, props.valueFormat, displayFormat.value)
  if (!date) return
  commit(date)
  close()
}

// Typing: Enter and leaving the field read the text; what does not fit stays, marked as invalid.
function readText() {
  const raw = text.value.trim()
  // Emptied text clears the value (the keyboard and touch way to clear); without allowClear it goes back.
  if (raw === '' && props.allowClear) return commit(null)
  const date = raw === '' ? null : parseDate(raw, displayFormat.value)
  if (raw !== '' && (!date || blocked(date))) return void (problem.value = rejected(date, displayFormat.value))
  problem.value = ''
  if (date && (!committed.value || date.getTime() !== committed.value.getTime())) commit(date)
  text.value = committed.value ? formatDate(committed.value, displayFormat.value, locale.value) : ''
  // A controlled value that did not change leaves the text as typed: show the value again on the next tick.
  void nextTick(() => (text.value = committed.value ? formatDate(committed.value, displayFormat.value, locale.value) : ''))
}
function onKeydown(event: KeyboardEvent) {
  if (off.value || event.isComposing) return
  if (event.key === 'ArrowDown' && !event.altKey) {
    event.preventDefault()
    setOpen(true)
    void nextTick().then(() => calendar.value?.focus())
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const typed = text.value.trim() !== (committed.value ? formatDate(committed.value, displayFormat.value, locale.value) : '')
    if (typed) readText()
    else setOpen(!isOpen.value)
  }
}
function onBlur(event: FocusEvent) {
  const panel = (event.relatedTarget as HTMLElement | null)?.closest('.i-picker-panel')
  if (panel) return
  if (!isOpen.value && text.value.trim() !== (committed.value ? formatDate(committed.value, displayFormat.value, locale.value) : '')) readText()
  emit('blur', event)
  field.onFieldBlur()
}
function clear() {
  commit(null)
  setOpen(false)
}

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
              @change="draft = $event"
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
