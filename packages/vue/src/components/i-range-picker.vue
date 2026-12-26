<!--
  What it does: Pair of fields that choose a start day and an end day from one calendar, with typing, presets and an optional time.
  How to use it: props modelValue, valueFormat, format, picker, disabledDate, showTime, allowClear, placeholder, separator, presets, disabled, size, status; slots suffixIcon; events update:modelValue, change, openChange, ok, focus, blur.
  Footprint: fluid, min-width 288px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: date-picker.
  Docs: https://element.ispa.tech/components/range-picker
-->
<script setup lang="ts">
import { addDays, compareDay, formatDate, parseDate, pickerRecipe, rangePickerRecipe, recipeClasses, startOfDay, type Picker } from '@ispa-tech/element-core'
import { computed, nextTick, ref, useAttrs, watch, type PropType } from 'vue'
import { NATIVE_CONTROL_RESET } from '../control-size'
import CalendarPanel from '../pickers/calendar-panel.vue'
import { readDate, writeDate } from '../pickers/date-value'
import PickerShell from '../pickers/picker-shell.vue'
import TimePanel from '../pickers/time-panel.vue'
import { usePickerBase } from '../pickers/use-date-field'

// class and style go to the root; every other attribute goes to the first input.
defineOptions({ name: 'IRangePicker', inheritAttrs: false })

type TimeConfig = { format?: string; use12Hours?: boolean; hourStep?: number; minuteStep?: number; secondStep?: number }
type Preset = { label: string; value: unknown }
type Pair = [Date | null, Date | null]

const props = defineProps({
  modelValue: { type: Array as PropType<unknown[] | null>, default: null },
  valueFormat: { type: String, default: '' },
  format: { type: String, default: '' },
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
const emit = defineEmits(['update:modelValue', 'change', 'openChange', 'ok', 'focus', 'blur'])

const attrs = useAttrs()
const { field, locale, weekStart, t, ready, rootAttrs, inputAttrs, blocked, rejected } = usePickerBase(() => props.disabledDate)

const timeConfig = computed(() => (props.showTime && props.picker === 'date' ? { format: 'HH:mm:ss', use12Hours: false, hourStep: 1, minuteStep: 1, secondStep: 1, ...(typeof props.showTime === 'object' ? props.showTime : {}) } : null))
const DEFAULT_FORMAT: Record<string, string> = { date: 'YYYY-MM-DD', week: 'GGGG-[W]WW', month: 'YYYY-MM', quarter: 'YYYY-[Q]Q', year: 'YYYY' }
const displayFormat = computed(() => props.format || (timeConfig.value ? `YYYY-MM-DD ${timeConfig.value.format}` : (DEFAULT_FORMAT[props.picker] ?? DEFAULT_FORMAT.date!)))
const committed = computed<Pair>(() => [0, 1].map((i) => readDate(props.modelValue?.[i], props.valueFormat, displayFormat.value)) as Pair)
const hasValue = computed(() => committed.value[0] !== null || committed.value[1] !== null)
const isDisabled = (i: number) => field.disabled() || (Array.isArray(props.disabled) ? props.disabled[i] === true : props.disabled)
const allDisabled = computed(() => isDisabled(0) && isDisabled(1))

const inputs = ref<HTMLInputElement[]>([])
const calendar = ref<InstanceType<typeof CalendarPanel> | null>(null)
const isOpen = ref(false)
const active = ref<0 | 1>(0)
const pending = ref<Pair>([null, null])
const texts = ref<[string, string]>(['', ''])
const viewDate = ref(startOfDay(new Date()))
const hover = ref<Date | null>(null)
const show = (d: Date | null) => (d ? formatDate(d, displayFormat.value, locale.value) : '')
// One end typed while the other is still missing: it stays in its field, with no value yet, until the other end is known.
const typed = ref<Pair | null>(null)
// Typed text that was not taken stays in its field, with the reason, until it is edited or the value changes.
const problem = ref<[string, string]>(['', ''])
watch(() => committed.value.map((d) => d?.getTime()).join(), () => {
  typed.value = null
  problem.value = ['', '']
})
const problemText = computed(() => problem.value[0] || problem.value[1])
// The fields show the pair being chosen while the panel is open, and the value (or the half that was typed) otherwise.
const shown = computed<Pair>(() => (isOpen.value ? pending.value : (typed.value ?? committed.value)))
watch([shown, displayFormat, locale], () => (texts.value = [0, 1].map((i) => (problem.value[i] ? texts.value[i]! : show(shown.value[i]!))) as [string, string]), { immediate: true })

function setOpen(next: boolean, which: 0 | 1 = active.value) {
  if (next && allDisabled.value) return
  if (next) active.value = which
  if (next === isOpen.value) {
    if (next) viewDate.value = new Date(pending.value[which] ?? committed.value[which] ?? viewDate.value)
    return
  }
  isOpen.value = next
  if (next) {
    pending.value = [...(typed.value ?? committed.value)]
    viewDate.value = new Date(pending.value[which] ?? startOfDay(new Date()))
  }
  emit('openChange', next)
}
const close = () => {
  setOpen(false)
  void nextTick(() => inputs.value[active.value]?.focus())
}

function commit(pair: Pair | null) {
  typed.value = null
  problem.value = ['', '']
  if (!pair) {
    pending.value = [null, null]
    emit('update:modelValue', null)
    emit('change', null, ['', ''])
    field.onFieldChange()
    return
  }
  const sorted = (compareDay(pair[0]!, pair[1]!) > 0 || (compareDay(pair[0]!, pair[1]!) === 0 && pair[0]! > pair[1]!) ? [pair[1], pair[0]] : pair) as [Date, Date]
  pending.value = sorted
  const values = sorted.map((d, i) => writeDate(d, props.modelValue?.[i], props.valueFormat, displayFormat.value, locale.value))
  emit('update:modelValue', values)
  emit('change', values, sorted.map(show))
  field.onFieldChange()
}
const withTime = (day: Date, from: Date | null) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), from?.getHours() ?? 0, from?.getMinutes() ?? 0, from?.getSeconds() ?? 0)

function set(date: Date) {
  const k = active.value
  // A new start asks for a new end, unless the end was chosen first.
  const next: Pair = k === 0 ? [date, pending.value[0] ? null : pending.value[1]] : [pending.value[0], date]
  pending.value = next
  typed.value = null
  if (next[0] && next[1]) {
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
  const next: Pair = [...pending.value]
  next[active.value] = date
  pending.value = next
}
function confirm() {
  if (!(pending.value[0] && pending.value[1])) return
  commit(pending.value)
  emit('ok', pending.value)
  close()
}
function usePreset(preset: Preset) {
  const value = preset.value as unknown[]
  const pair = [0, 1].map((i) => readDate(value?.[i], props.valueFormat, displayFormat.value)) as Pair
  if (!pair[0] || !pair[1]) return
  commit(pair)
  close()
}

// Typing: Enter and leaving a field read its text; text that does not fit goes back to what the field showed.
function readText(i: 0 | 1) {
  const raw = texts.value[i].trim()
  const date = raw ? parseDate(raw, displayFormat.value) : null
  // Emptying both fields clears the value; emptying one goes back.
  if (!raw && props.allowClear && !texts.value[i === 0 ? 1 : 0].trim()) {
    commit(null)
    return
  }
  if (raw && (!date || blocked(date))) return void (problem.value[i] = rejected(date, displayFormat.value))
  if (!date) {
    texts.value = [show(shown.value[0]), show(shown.value[1])]
    return
  }
  problem.value[i] = ''
  const next: Pair = [...shown.value]
  next[i] = date
  if (next[0] && next[1]) {
    commit(next)
  } else typed.value = pending.value = next
  void nextTick(() => (texts.value = [show(shown.value[0]), show(shown.value[1])]))
}
const changedText = (i: 0 | 1) => texts.value[i].trim() !== show(shown.value[i])
// Closing shows the value again, so the text typed so far is read first.
function dismiss() {
  const edited = ([0, 1] as const).filter(changedText)
  for (const i of edited) readText(i)
  // A chosen, unconfirmed time is kept on a press outside or Tab, when both ends are there. Escape drops it.
  const times = (pair: Pair) => pair.map((d) => d?.getTime()).join()
  if (isOpen.value && timeConfig.value && !edited.length && pending.value[0] && pending.value[1] && times(pending.value) !== times(committed.value)) commit(pending.value)
  setOpen(false)
}
const leave = () => {
  dismiss()
  inputs.value[active.value]?.focus()
}
function onKeydown(event: KeyboardEvent, i: 0 | 1) {
  if (event.isComposing || isDisabled(i)) return
  if (event.key === 'ArrowDown' && !event.altKey) {
    event.preventDefault()
    setOpen(true, i)
    void nextTick().then(() => calendar.value?.focus())
  } else if (event.key === 'Enter') {
    event.preventDefault()
    if (changedText(i)) readText(i)
    else setOpen(!isOpen.value, i)
  }
}
function onBlur(event: FocusEvent, i: 0 | 1) {
  if ((event.relatedTarget as HTMLElement | null)?.closest('.i-picker-panel')) return
  if (changedText(i)) readText(i)
  emit('blur', event)
  field.onFieldBlur()
}
const clear = () => {
  commit(null)
  setOpen(false)
}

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
    @update:open="dismiss"
    @clear="clear"
    @escape="close"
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
            <button type="button" :class="look.ok" :disabled="!(pending[0] && pending[1])" data-part="ok" @click="confirm">{{ t('ispa.datepicker.ok', 'OK') }}</button>
          </div>
        </div>
      </div>
    </template>
  </PickerShell>
</template>
