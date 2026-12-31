<!--
  What it does: Pair of fields that choose a start day and an end day from one calendar, with typing, presets and an optional time.
  How to use it: props modelValue, valueFormat, format, inputFormats, picker, disabledDate, showTime, allowClear, placeholder, separator, presets, disabled, size, status; slots suffixIcon; events update:modelValue, change, openChange, ok, focus, blur, textError.
  Footprint: fluid, min-width 288px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: date-picker.
  Docs: https://element.ispa.tech/components/range-picker
-->
<script setup lang="ts">
import { addDays, awaitsOtherEnd, dayInPair, formatDate, pickerRecipe, rangePickerRecipe, recipeClasses, startOfDay, type Picker, isImeKey } from '@ispa-tech/element-core'
import { computed, nextTick, ref, useAttrs, watch, type PropType } from 'vue'
import { NATIVE_CONTROL_RESET } from '../control-size'
import CalendarPanel from '../pickers/calendar-panel.vue'
import { readDate, writeDate } from '../pickers/date-value'
import PickerShell from '../pickers/picker-shell.vue'
import TimePanel from '../pickers/time-panel.vue'
import { usePickerBase } from '../pickers/use-date-field'
import { useHeldText } from '../pickers/use-held-text'
import { useRangeDraft, type Pair } from '../pickers/use-range-draft'

// class and style go to the root; every other attribute goes to the first input.
defineOptions({ name: 'IRangePicker', inheritAttrs: false })

type TimeConfig = { format?: string; use12Hours?: boolean; hourStep?: number; minuteStep?: number; secondStep?: number }
type Preset = { label: string; value: unknown }
const props = defineProps({
  modelValue: { type: Array as PropType<unknown[] | null>, default: null },
  valueFormat: { type: String, default: '' },
  format: { type: String, default: '' },
  inputFormats: { type: Array as PropType<string[]>, default: () => [] },
  picker: { type: String as PropType<Picker>, default: 'date' },
  disabledDate: { type: Function as PropType<((current: any) => boolean) | null>, default: null },
  showTime: { type: [Boolean, Object] as PropType<boolean | TimeConfig>, default: false },
  allowClear: { type: Boolean, default: true },
  placeholder: { type: Array as PropType<string[]>, default: () => [] },
  separator: { type: String, default: '' },
  presets: { type: Array as PropType<Preset[]>, default: () => [] },
  disabled: { type: [Boolean, Array] as PropType<boolean | boolean[]>, default: false },
  size: { type: String, default: 'base' },
  status: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'change', 'openChange', 'ok', 'focus', 'blur', 'textError'])

const attrs = useAttrs()
const { field, locale, weekStart, t, ready, rootAttrs, inputAttrs, blocked, parse } = usePickerBase(() => props.disabledDate)

const timeConfig = computed(() => (props.showTime && props.picker === 'date' ? { format: 'HH:mm:ss', use12Hours: false, hourStep: 1, minuteStep: 1, secondStep: 1, ...(typeof props.showTime === 'object' ? props.showTime : {}) } : null))
const DEFAULT_FORMAT: Record<string, string> = { date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY' }
const displayFormat = computed(() => props.format || (timeConfig.value ? `YYYY-MM-DD ${timeConfig.value.format}` : (DEFAULT_FORMAT[props.picker] ?? DEFAULT_FORMAT.date!)))
const committed = computed<Pair>(() => [0, 1].map((i) => readDate(props.modelValue?.[i], props.valueFormat, displayFormat.value, locale.value)) as Pair)
const hasValue = computed(() => committed.value[0] !== null || committed.value[1] !== null)
const isDisabled = (i: number) => field.disabled() || (Array.isArray(props.disabled) ? props.disabled[i] === true : props.disabled)
// The page fixed this end. Not when the form is disabled: it is while it is saved.
const closed = (i: 0 | 1) => Array.isArray(props.disabled) && props.disabled[i] === true
const allDisabled = computed(() => isDisabled(0) && isDisabled(1))

const inputs = ref<HTMLInputElement[]>([])
const calendar = ref<InstanceType<typeof CalendarPanel> | null>(null)
const isOpen = ref(false)
const active = ref<0 | 1>(0)
const pending = ref<Pair>([null, null])
const viewDate = ref(startOfDay(new Date()))
const hover = ref<Date | null>(null)
const show = (d: Date | null) => (d ? formatDate(d, displayFormat.value, locale.value) : '')
const { texts, typed, problem, refused, shown, changedText, unread, chosen, ahead, accept, cancel, readText, submit, keep, missing, take, choose, ready: textsRead, blur } = useRangeDraft({
  committed,
  isOpen,
  pending,
  inputs,
  show,
  formatting: () => [displayFormat.value, locale.value].join(),
  parse: (raw, i) => parse(raw, displayFormat.value, committed.value[i], 'datepicker', props.picker === 'week' ? [] : props.inputFormats),
  incomplete: () => t('ispa.rangepicker.incomplete', 'Enter both dates'),
  allowClear: () => props.allowClear,
  closed,
  awaits: (pair, i) => awaitsOtherEnd(pair, committed.value, i),
  commit: (pair) => commit(pair),
  blocked: (date) => (blocked(date) ? t('ispa.datepicker.blocked', 'This date is not available') : ''),
})
const problemText = computed(() => problem.value[0] || problem.value[1])

function setOpen(next: boolean, which: 0 | 1 = active.value) {
  if (next && allDisabled.value) return
  if (next) active.value = closed(which) ? (which ? 0 : 1) : which
  if (next === isOpen.value) {
    if (next) viewDate.value = new Date(pending.value[which] ?? committed.value[which] ?? viewDate.value)
    return
  }
  isOpen.value = next
  if (next) {
    pending.value = [...(typed.value ?? committed.value)]
    // A missing end opens on the month of the other one.
    viewDate.value = new Date(pending.value[which] ?? pending.value[which ? 0 : 1] ?? startOfDay(new Date()))
  }
  emit('openChange', next)
}
const close = () => {
  setOpen(false)
  void nextTick(() => inputs.value[active.value]?.focus())
}

function commit(pair: Pair | null) {
  if (!pair) {
    accept([null, null])
    emit('update:modelValue', null)
    emit('change', null, ['', ''])
    field.onFieldChange()
    return
  }
  const [from, to] = pair
  // An end that the page disabled can be missing.
  const backwards = !!from && !!to && from > to
  if (backwards && (closed(0) || closed(1))) {
    // The swap would change the end that the page fixed.
    typed.value = pending.value = pair
    problem.value = ['', t('ispa.timepicker.end_before_start', 'The end is before the start')]
    return false
  }
  const sorted: Pair = backwards ? [to, from] : pair
  accept(sorted)
  const values = sorted.map((d, i) => writeDate(d, props.modelValue?.[i], props.valueFormat, displayFormat.value, locale.value))
  emit('update:modelValue', values)
  emit('change', values, sorted.map(show))
  field.onFieldChange()
}
const withTime = (day: Date, from: Date | null) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), from?.getHours() ?? 0, from?.getMinutes() ?? 0, from?.getSeconds() ?? 0)

function set(date: Date) {
  const k = active.value
  choose(k)
  // The old value of an end whose text was refused is not used.
  const next = dayInPair(pending.value.map((d, i) => (refused.value[i] ? null : d)) as Pair, k, date, closed)
  pending.value = next
  // What was typed goes along with the choice.
  typed.value = typed.value && next
  if (missing(next) < 0) {
    if (timeConfig.value) return // OK commits once both have a day and a time
    commit(next)
    close()
  } else active.value = k === 0 ? 1 : 0
}
function pick(date: Date) {
  if (props.picker === 'week') date = addDays(date, -((date.getDay() - weekStart.value + 7) % 7))
  viewDate.value = date
  set(timeConfig.value ? withTime(date, pending.value[active.value] ?? committed.value[active.value]) : date)
}
function changeTime(date: Date) {
  choose(active.value)
  const next: Pair = [...pending.value]
  next[active.value] = date
  pending.value = next
  // What was typed goes along with the choice.
  typed.value = typed.value && next
}
const complete = computed(() => pending.value.some(Boolean) && missing(pending.value) < 0)
function confirm() {
  if (!textsRead() || !complete.value || !take(pending.value)) return
  emit('ok', pending.value)
  close()
}
function usePreset(preset: Preset) {
  const value = preset.value as unknown[]
  const pair = [0, 1].map((i) => readDate(value?.[i], props.valueFormat, displayFormat.value, locale.value)) as Pair
  if (!pair[0] || !pair[1]) return
  commit(pair)
  close()
}

// Escape cancels. A press anywhere outside leaves the control: what the fields show is taken, or refused.
// Tab keeps the draft; it is committed by the blur, if the focus leaves the control.
function dismiss(reason?: 'press' | 'tab') {
  if (reason === 'tab') keep()
  else submit()
  setOpen(false)
}
const escape = () => {
  cancel()
  close()
}
const leave = () => {
  dismiss('tab')
  inputs.value[active.value]?.focus()
}
function onKeydown(event: KeyboardEvent, i: 0 | 1) {
  if (isImeKey(event) || isDisabled(i)) return
  if (event.key === 'ArrowDown' && !event.altKey) {
    event.preventDefault()
    setOpen(true, i)
    void nextTick().then(() => calendar.value?.focus())
  } else if (event.key === 'Enter') {
    event.preventDefault()
    if (changedText(i)) readText(i)
    else if (chosen()) {
      submit()
      if (!problemText.value) setOpen(false)
    } else setOpen(!isOpen.value, i)
  } else if (event.key === 'Escape' && !isOpen.value && unread()) {
    // With the panel closed: only the text goes back, and a dialog around the field stays open.
    event.preventDefault()
    event.stopPropagation()
    cancel()
  }
}
function onBlur(event: FocusEvent, i: 0 | 1) {
  if ((event.relatedTarget as HTMLElement | null)?.closest('.i-picker-panel')) return
  blur(event, i)
  emit('blur', event)
  field.onFieldBlur()
}
const clear = () => {
  commit(null)
  setOpen(false)
}

useHeldText({
  inputs: () => inputs.value,
  problems: () => problem.value,
  unread: ahead,
  settle: submit,
  cancel,
  hush: () => (problem.value = ['', '']),
  texts: () => texts.value,
  off: () => (Array.isArray(props.disabled) ? !!props.disabled[0] && !!props.disabled[1] : props.disabled),
  report: (message) => emit('textError', message),
})

const state = computed(() => props.status || field.status())
const placeholderOf = (i: 0 | 1) => props.placeholder[i] || t(i === 0 ? 'ispa.rangepicker.start' : 'ispa.rangepicker.end', i === 0 ? 'Start date' : 'End date')
const timeValue = computed(() => pending.value[active.value])
const describedBy = (i: number, errorId: string) => field.describedBy(i === 0 ? attrs['aria-describedby'] : undefined, problem.value[i] && errorId)
const look = recipeClasses(rangePickerRecipe).parts
const inputClass = recipeClasses(pickerRecipe).parts.input
const WIDTH = recipeClasses(rangePickerRecipe, { sized: true }).root
defineExpose({ focus: () => inputs.value[0]?.focus(), blur: () => inputs.value.forEach((el) => el.blur()), open: () => setOpen(true, 0), close: () => setOpen(false) })
</script>

<template>
  <PickerShell
    :open="isOpen"
    :size="size"
    :status="problemText ? 'error' : state"
    :error-text="problemText"
    :disabled="allDisabled"
    :page-class="rootAttrs.class"
    :class="rootAttrs.class"
    :style="rootAttrs.style"
    :width="WIDTH"
    :can-clear="allowClear && hasValue && !allDisabled"
    :clear-label="t('ispa.datepicker.clear', 'Clear')"
    @update:open="(_, reason) => dismiss(reason)"
    @clear="clear"
    @escape="escape"
    @leave="leave"
  >
    <template #default="{ panelId, errorId }">
      <template v-for="i in [0, 1] as const" :key="i">
        <span v-if="i === 1" :class="look.separator" aria-hidden="true" data-part="separator">
          <template v-if="separator">{{ separator }}</template>
          <svg v-else :class="look.arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h14M12 5l5 5-5 5" /></svg>
        </span>
        <input
          :ref="(el) => (inputs[i] = el as HTMLInputElement)"
          :id="i === 0 ? field.id() : undefined"
          :class="[inputClass, NATIVE_CONTROL_RESET, isOpen && active === i ? look.current : null]"
          v-bind="i === 0 ? inputAttrs : { 'aria-describedby': field.describedBy() }"
          v-model="texts[i]"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-haspopup="dialog"
          :aria-expanded="isOpen ? 'true' : 'false'"
          :aria-controls="panelId"
          :aria-label="placeholderOf(i)"
          :aria-invalid="problem[i] || state === 'error' ? 'true' : undefined"
          :aria-describedby="describedBy(i, errorId)"
          :placeholder="placeholderOf(i)"
          :disabled="isDisabled(i)"
          :data-part="i === 0 ? 'start' : 'end'"
          @input="problem[i] = ''"
          @click="setOpen(true, i)"
          @keydown="onKeydown($event, i)"
          @focus="emit('focus', $event)"
          @blur="onBlur($event, i)"
        />
      </template>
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
              :selected="null"
              :range-start="pending[0]"
              :range-end="pending[1]"
              :hover="pending[0] && !pending[1] ? hover : null"
              :disabled-date="disabledDate ? blocked : null"
              :locale="locale"
              :week-start="weekStart"
              @hover="hover = $event"
              @pick="pick"
            />
            <TimePanel
              v-if="timeConfig"
              :value="timeValue"
              :format="timeConfig.format!"
              :use12-hours="timeConfig.use12Hours"
              :hour-step="timeConfig.hourStep"
              :minute-step="timeConfig.minuteStep"
              :second-step="timeConfig.secondStep"
              @change="changeTime"
            />
          </div>
          <div v-if="timeConfig" :class="look.footer" data-part="footer">
            <button type="button" :class="look.ok" :disabled="!complete" data-part="ok" @click="confirm">{{ t('ispa.datepicker.ok', 'OK') }}</button>
          </div>
        </div>
      </div>
    </template>
  </PickerShell>
</template>
