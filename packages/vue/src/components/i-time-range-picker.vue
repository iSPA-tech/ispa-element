<!--
  What it does: Pair of fields that choose a start time and an end time of day, with the columns of the time picker.
  How to use it: props modelValue, valueFormat, format, use12Hours, hourStep, minuteStep, secondStep, allowClear, placeholder, separator, allowOvernight, disabled, size, status; slots suffixIcon; events update:modelValue, change, openChange, ok, focus, blur.
  Footprint: fluid, min-width 240px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: time-picker.
  Docs: https://element.ispa.tech/components/time-range-picker
-->
<script setup lang="ts">
import { formatDate, parseDate, recipeClasses, timeRangePickerRecipe } from '@ispa-tech/element-core'
import { computed, nextTick, ref, useAttrs, useId, watch, type PropType } from 'vue'
import { NATIVE_CONTROL_RESET } from '../control-size'
import { readDate, writeDate } from '../pickers/date-value'
import PickerShell from '../pickers/picker-shell.vue'
import TimePanel from '../pickers/time-panel.vue'
import { usePickerBase } from '../pickers/use-date-field'

// class and style go to the root; every other attribute goes to the first input.
defineOptions({ name: 'ITimeRangePicker', inheritAttrs: false })

type Pair = [Date | null, Date | null]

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
  /** An end before the start is kept as entered and marked "Next day", for a shift over midnight. Without it the two swap. */
  allowOvernight: { type: Boolean, default: false },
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
const texts = ref<[string, string]>(['', ''])
const show = (d: Date | null) => (d ? formatDate(d, props.format, locale.value) : '')
// One end typed while the other is still missing: it stays in its field, with no value yet, until the other end is known.
const typed = ref<Pair | null>(null)
// Typed text that was not taken stays in its field, with the reason, until it is edited or the value changes.
const problem = ref<[string, string]>(['', ''])
watch(() => committed.value.map((d) => d?.getTime()).join(), () => {
  typed.value = null
  problem.value = ['', '']
})
const problemText = computed(() => problem.value[0] || problem.value[1])
const shown = computed<Pair>(() => (isOpen.value ? pending.value : (typed.value ?? committed.value)))
watch([shown, () => props.format, locale], () => (texts.value = [0, 1].map((i) => (problem.value[i] ? texts.value[i]! : show(shown.value[i]!))) as [string, string]), { immediate: true })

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

const seconds = (d: Date) => d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()
// The line after the end field: the swap is said out loud, and an overnight end is named.
const swapped = ref(false)
const hintId = useId()
const hint = computed(() => {
  const [from, to] = shown.value
  if (!from || !to) return ''
  if (props.allowOvernight) return seconds(from) > seconds(to) ? t('ispa.timepicker.next_day', 'Next day') : ''
  return swapped.value ? t('ispa.timepicker.swapped', 'Swapped') : ''
})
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
  swapped.value = !props.allowOvernight && seconds(pair[0]!) > seconds(pair[1]!)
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
  if (!pending.value[0]) return
  commit(pending.value)
  emit('ok', pending.value)
  close()
}

function readText(i: 0 | 1) {
  const raw = texts.value[i].trim()
  const date = raw ? parseDate(raw, props.format) : null
  if (raw && !date) return void (problem.value[i] = rejected(null, props.format, 'timepicker'))
  problem.value[i] = ''
  if (!raw && props.allowClear && !texts.value[i === 0 ? 1 : 0].trim()) {
    commit(null)
  } else if (date) {
    const next: Pair = [...shown.value]
    next[i] = date
    if (next[0] && next[1]) {
      commit(next)
    } else typed.value = pending.value = next
  }
  void nextTick(() => (texts.value = [show(shown.value[0]), show(shown.value[1])]))
}
const changedText = (i: 0 | 1) => texts.value[i].trim() !== show(shown.value[i])
// Closing shows the value again, so the text typed so far is read first.
function dismiss() {
  const edited = ([0, 1] as const).filter(changedText)
  for (const i of edited) readText(i)
  // Chosen, unconfirmed times are kept on a press outside or Tab, when both ends are there. Escape drops them.
  const times = (pair: Pair) => pair.map((d) => d?.getTime()).join()
  if (isOpen.value && !edited.length && pending.value[0] && pending.value[1] && times(pending.value) !== times(committed.value)) commit(pending.value)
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
    void nextTick().then(() => panel.value?.focus())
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
const placeholderOf = (i: 0 | 1) => props.placeholder[i] || t(i === 0 ? 'ispa.timepicker.start' : 'ispa.timepicker.end', i === 0 ? 'Start time' : 'End time')
const describedBy = (i: number, errorId: string) => field.describedBy(i === 0 ? attrs['aria-describedby'] : undefined, i === 1 && hint.value && hintId, problem.value[i] && errorId)
const look = recipeClasses(timeRangePickerRecipe).parts
const WIDTH = recipeClasses(timeRangePickerRecipe, { sized: true }).root
const INPUT = 'h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed'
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
    icon="clock"
    :can-clear="allowClear && hasValue && !allDisabled"
    :clear-label="t('ispa.timepicker.clear', 'Clear')"
    :panel-label="t('ispa.timepicker.panel', 'Time')"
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
      <span :id="hintId" :class="hint ? 'shrink-0 text-xs whitespace-nowrap text-ink-muted' : 'sr-only'" aria-live="polite" data-part="hint">{{ hint }}</span>
    </template>
    <template v-if="$slots.suffixIcon" #suffix><slot name="suffixIcon" /></template>
    <template #panel>
      <div v-if="ready" :class="look.body">
        <TimePanel ref="panel" :value="pending[active]" :format="format" :use12-hours="use12Hours" :hour-step="hourStep" :minute-step="minuteStep" :second-step="secondStep" @change="changeTime" />
        <div :class="look.footer" data-part="footer">
          <button type="button" :class="look.ok" :disabled="!pending[active]" data-part="ok" @click="confirm">{{ active === 0 ? t('ispa.datepicker.next', 'Next') : t('ispa.datepicker.ok', 'OK') }}</button>
        </div>
      </div>
    </template>
  </PickerShell>
</template>
