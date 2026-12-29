<!--
  What it does: Pair of fields that choose a start time and an end time of day, with the columns of the time picker.
  How to use it: props modelValue, valueFormat, format, use12Hours, hourStep, minuteStep, secondStep, allowClear, placeholder, separator, allowOvernight, autoSwap, disabled, size, status; slots suffixIcon; events update:modelValue, change, openChange, ok, focus, blur.
  Footprint: fluid, min-width 240px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: time-picker.
  Docs: https://element.ispa.tech/components/time-range-picker
-->
<script setup lang="ts">
import { awaitsOtherEnd, formatDate, parseDate, recipeClasses, secondOfDay as seconds, timeRangePickerRecipe } from '@ispa-tech/element-core'
import { computed, nextTick, ref, useAttrs, useId, watch, type PropType } from 'vue'
import { NATIVE_CONTROL_RESET } from '../control-size'
import { readDate, writeDate } from '../pickers/date-value'
import PickerShell from '../pickers/picker-shell.vue'
import TimePanel from '../pickers/time-panel.vue'
import { usePickerBase } from '../pickers/use-date-field'
import { useRangeDraft, type Pair } from '../pickers/use-range-draft'

// class and style go to the root; every other attribute goes to the first input.
defineOptions({ name: 'ITimeRangePicker', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Array as PropType<unknown[] | null>, default: null },
  valueFormat: { type: String, default: '' },
  format: { type: String, default: 'HH:mm:ss' },
  use12Hours: { type: Boolean, default: false },
  hourStep: { type: Number, default: 1 },
  minuteStep: { type: Number, default: 1 },
  secondStep: { type: Number, default: 1 },
  allowClear: { type: Boolean, default: true },
  placeholder: { type: Array as PropType<string[]>, default: () => [] },
  separator: { type: String, default: '' },
  /** An end before the start is kept as entered and marked "Next day", for a shift over midnight. Without it the range is invalid. */
  allowOvernight: { type: Boolean, default: false },
  /** Swap an end before the start instead of refusing it. `allowOvernight` wins. */
  autoSwap: { type: Boolean, default: false },
  disabled: { type: [Boolean, Array] as PropType<boolean | boolean[]>, default: false },
  size: { type: String, default: 'base' },
  status: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'change', 'openChange', 'ok', 'focus', 'blur'])

const attrs = useAttrs()
const { field, locale, t, ready, rootAttrs, inputAttrs, rejected } = usePickerBase(() => null)

const committed = computed<Pair>(() => [0, 1].map((i) => readDate(props.modelValue?.[i], props.valueFormat, props.format)) as Pair)
const hasValue = computed(() => committed.value[0] !== null || committed.value[1] !== null)
const isDisabled = (i: number) => field.disabled() || (Array.isArray(props.disabled) ? props.disabled[i] === true : props.disabled)
const allDisabled = computed(() => isDisabled(0) && isDisabled(1))

const inputs = ref<HTMLInputElement[]>([])
const panel = ref<InstanceType<typeof TimePanel> | null>(null)
const isOpen = ref(false)
const active = ref<0 | 1>(0)
const pending = ref<Pair>([null, null])
const show = (d: Date | null) => (d ? formatDate(d, props.format, locale.value) : '')
const { texts, typed, problem, shown, changedText, cancel, keep, blur } = useRangeDraft({
  committed,
  isOpen,
  pending,
  inputs,
  show,
  formatting: () => [props.format, locale.value].join(),
  readText: (i, hold) => readText(i, hold),
  commit: (pair) => commit(pair),
  confirmable: () => true,
})
const problemText = computed(() => problem.value[0] || problem.value[1])

function setOpen(next: boolean, which: 0 | 1 = active.value) {
  if (next && allDisabled.value) return
  if (next) active.value = which
  if (next === isOpen.value) return
  isOpen.value = next
  if (next) {
    swapped.value = false
    pending.value = [...(typed.value ?? committed.value)]
  }
  emit('openChange', next)
}
const close = () => {
  setOpen(false)
  void nextTick(() => inputs.value[active.value]?.focus())
}

// An end before the start is refused: it stays as entered, with the reason, and is not the value.
const backwards = ([from, to]: Pair) => !!from && !!to && !props.allowOvernight && !props.autoSwap && seconds(from) > seconds(to)
const orderText = computed(() => (backwards(shown.value) ? t('ispa.timepicker.end_before_start', 'The end is before the start') : ''))
// The line after the end field: the swap is said out loud, and an overnight end is named.
const swapped = ref(false)
const hintId = useId()
// It is said of the pair in the fields: a value that goes away takes it along, also when the page took it.
watch(
  () => !committed.value[0] || !committed.value[1],
  (gone) => gone && (swapped.value = false),
)
const hint = computed(() => {
  const [from, to] = shown.value
  if (!from || !to) return ''
  if (props.allowOvernight) return seconds(from) > seconds(to) ? t('ispa.timepicker.next_day', 'Next day') : ''
  return swapped.value ? t('ispa.timepicker.swapped', 'Swapped') : ''
})
function commit(pair: Pair | null) {
  if (pair && backwards(pair)) {
    problem.value = ['', '']
    typed.value = pending.value = pair
    return
  }
  typed.value = null
  problem.value = ['', '']
  if (!pair) {
    pending.value = [null, null]
    emit('update:modelValue', null)
    emit('change', null, ['', ''])
    field.onFieldChange()
    return
  }
  swapped.value = !props.allowOvernight && props.autoSwap && seconds(pair[0]!) > seconds(pair[1]!)
  const sorted = (swapped.value ? [pair[1], pair[0]] : pair) as [Date, Date]
  pending.value = sorted
  const values = sorted.map((d, i) => writeDate(d, props.modelValue?.[i], props.valueFormat, props.format, locale.value))
  emit('update:modelValue', values)
  emit('change', values, sorted.map(show))
  field.onFieldChange()
}
function changeTime(date: Date) {
  const next: Pair = [...pending.value]
  next[active.value] = date
  pending.value = next
}
// OK on the start moves to the end; OK on the end commits the pair.
function confirm() {
  if (!pending.value[active.value]) return
  if (active.value === 0) {
    active.value = 1
    // By keyboard the focus goes to the columns of the end (OK is off until a time is chosen in them).
    if (document.activeElement?.closest('.i-picker-panel')) void panel.value?.focus()
    return
  }
  if (!pending.value[0] || backwards(pending.value)) return
  commit(pending.value)
  emit('ok', pending.value)
  close()
}

function readText(i: 0 | 1, hold = false) {
  const raw = texts.value[i].trim()
  const date = raw ? parseDate(raw, props.format) : null
  if (raw && !date) return void (problem.value[i] = rejected(null, props.format, 'timepicker'))
  problem.value[i] = ''
  if (!raw && props.allowClear && !texts.value[i === 0 ? 1 : 0].trim()) {
    commit(null)
  } else if (date) {
    const next: Pair = [...shown.value]
    next[i] = date
    if (next[0] && next[1] && !hold && (props.allowOvernight || !awaitsOtherEnd(next, committed.value, i, seconds))) {
      commit(next)
    } else {
      swapped.value = false
      typed.value = pending.value = next
    }
  }
  void nextTick(() => (texts.value = [show(shown.value[0]), show(shown.value[1])]))
}
// Escape and a press outside cancel. Tab keeps the draft; it is committed by the blur, if the focus leaves the control.
function dismiss(reason?: 'outside' | 'tab') {
  if (reason === 'outside') cancel()
  else keep()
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
  if (event.isComposing || isDisabled(i)) return
  if (event.key === 'ArrowDown' && !event.altKey) {
    event.preventDefault()
    setOpen(true, i)
    void nextTick().then(() => panel.value?.focus())
  } else if (event.key === 'Enter') {
    event.preventDefault()
    if (changedText(i)) readText(i)
    else setOpen(!isOpen.value, i)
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

const state = computed(() => props.status || field.status())
const placeholderOf = (i: 0 | 1) => props.placeholder[i] || t(i === 0 ? 'ispa.timepicker.start' : 'ispa.timepicker.end', i === 0 ? 'Start time' : 'End time')
const describedBy = (i: number, errorId: string) => field.describedBy(i === 0 ? attrs['aria-describedby'] : undefined, i === 1 && hint.value && hintId, (problem.value[i] || (i === 1 && orderText.value)) && errorId)
const look = recipeClasses(timeRangePickerRecipe).parts
const WIDTH = recipeClasses(timeRangePickerRecipe, { sized: true }).root
const INPUT = 'h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed'
defineExpose({ focus: () => inputs.value[0]?.focus(), blur: () => inputs.value.forEach((el) => el.blur()), open: () => setOpen(true, 0), close: () => setOpen(false) })
</script>

<template>
  <PickerShell
    :open="isOpen"
    :size="size"
    :status="problemText || orderText ? 'error' : state"
    :error-text="problemText || orderText"
    :disabled="allDisabled"
    :page-class="rootAttrs.class"
    :class="rootAttrs.class"
    :style="rootAttrs.style"
    :width="WIDTH"
    icon="clock"
    :can-clear="allowClear && hasValue && !allDisabled"
    :clear-label="t('ispa.timepicker.clear', 'Clear')"
    :panel-label="t('ispa.timepicker.panel', 'Time')"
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
          :class="[INPUT, NATIVE_CONTROL_RESET, isOpen && active === i ? look.current : null]"
          v-bind="i === 0 ? inputAttrs : { 'aria-describedby': field.describedBy() }"
          v-model="texts[i]"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-haspopup="dialog"
          :aria-expanded="isOpen ? 'true' : 'false'"
          :aria-controls="panelId"
          :aria-label="placeholderOf(i)"
          :aria-invalid="problem[i] || (i === 1 && orderText) || state === 'error' ? 'true' : undefined"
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
      <span :id="hintId" :class="hint ? 'shrink-0 text-xs whitespace-nowrap text-ink-muted' : 'sr-only'" aria-live="polite" data-part="hint">{{ hint }}</span>
    </template>
    <template v-if="$slots.suffixIcon" #suffix><slot name="suffixIcon" /></template>
    <template #panel>
      <div v-if="ready" :class="look.body">
        <TimePanel ref="panel" :value="pending[active]" :format="format" :use12-hours="use12Hours" :hour-step="hourStep" :minute-step="minuteStep" :second-step="secondStep" @change="changeTime" />
        <div :class="look.footer" data-part="footer">
          <button type="button" :class="look.ok" :disabled="!pending[active] || (active === 1 && backwards(pending))" data-part="ok" @click="confirm">{{ active === 0 ? t('ispa.datepicker.next', 'Next') : t('ispa.datepicker.ok', 'OK') }}</button>
        </div>
      </div>
    </template>
  </PickerShell>
</template>
