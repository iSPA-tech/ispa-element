<!--
  What it does: Pair of fields that choose a start time and an end time of day, with the columns of the time picker.
  How to use it: props modelValue, valueFormat, format, use12Hours, hourStep, minuteStep, secondStep, allowClear, placeholder, separator, disabled, size, status; slots suffixIcon; events update:modelValue, change, openChange, ok, focus, blur.
  Footprint: fluid, min-width 240px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: time-picker.
  Docs: https://element.ispa.io/components/time-range-picker
-->
<script setup lang="ts">
import { formatDate, parseDate } from '@ispa-tech/element-core'
import { computed, nextTick, ref, watch, type PropType } from 'vue'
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
  disabled: { type: [Boolean, Array] as PropType<boolean | boolean[]>, default: false },
  size: { type: String, default: 'base' },
  status: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'change', 'openChange', 'ok', 'focus', 'blur'])

const { field, locale, t, ready, rootAttrs, inputAttrs } = usePickerBase(() => null)

const committed = computed<Pair>(() => [0, 1].map((i) => readDate(props.modelValue?.[i], props.valueFormat, props.format)) as Pair)
const hasValue = computed(() => committed.value[0] !== null || committed.value[1] !== null)
const isDisabled = (i: number) => (Array.isArray(props.disabled) ? props.disabled[i] === true : props.disabled)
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
watch(() => committed.value.map((d) => d?.getTime()).join(), () => (typed.value = null))
const shown = computed<Pair>(() => (isOpen.value ? pending.value : (typed.value ?? committed.value)))
watch([shown, () => props.format, locale], () => (texts.value = [show(shown.value[0]), show(shown.value[1])]), { immediate: true })

function setOpen(next: boolean, which: 0 | 1 = active.value) {
  if (next && allDisabled.value) return
  if (next) active.value = which
  if (next === isOpen.value) return
  isOpen.value = next
  if (next) pending.value = [...(typed.value ?? committed.value)]
  emit('openChange', next)
}
const close = () => {
  setOpen(false)
  void nextTick(() => inputs.value[active.value]?.focus())
}

const seconds = (d: Date) => d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()
function commit(pair: Pair | null) {
  typed.value = null
  if (!pair) {
    pending.value = [null, null]
    emit('update:modelValue', null)
    emit('change', null, ['', ''])
    field.onFieldChange()
    return
  }
  const sorted = (seconds(pair[0]!) > seconds(pair[1]!) ? [pair[1], pair[0]] : pair) as [Date, Date]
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
  for (const i of [0, 1] as const) if (changedText(i)) readText(i)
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
const BUTTON = 'min-h-7 cursor-pointer rounded-md px-2 text-sm outline-none focus-visible:outline-2 focus-visible:outline-focus'
const INPUT = 'h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed'
defineExpose({ focus: () => inputs.value[0]?.focus(), blur: () => inputs.value.forEach((el) => el.blur()), open: () => setOpen(true, 0), close: () => setOpen(false) })
</script>

<template>
  <PickerShell
    :open="isOpen"
    :size="size"
    :status="state"
    :disabled="allDisabled"
    :page-class="rootAttrs.class"
    :class="rootAttrs.class"
    :style="rootAttrs.style"
    width="w-60"
    icon="clock"
    :can-clear="allowClear && hasValue && !allDisabled"
    :clear-label="t('ispa.timepicker.clear', 'Clear')"
    :panel-label="t('ispa.timepicker.panel', 'Time')"
    @update:open="dismiss"
    @clear="clear"
    @escape="close"
    @leave="leave"
  >
    <template #default="{ panelId }">
      <template v-for="i in [0, 1] as const" :key="i">
        <span v-if="i === 1" class="flex shrink-0 items-center text-ink-faint" aria-hidden="true" data-part="separator">
          <template v-if="separator">{{ separator }}</template>
          <svg v-else class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h14M12 5l5 5-5 5" /></svg>
        </span>
        <input
          :ref="(el) => (inputs[i] = el as HTMLInputElement)"
          :id="i === 0 ? field.id() : undefined"
          :class="[INPUT, NATIVE_CONTROL_RESET, isOpen && active === i ? 'font-semibold' : null]"
          v-bind="i === 0 ? inputAttrs : {}"
          v-model="texts[i]"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-haspopup="dialog"
          :aria-expanded="isOpen ? 'true' : 'false'"
          :aria-controls="panelId"
          :aria-label="placeholderOf(i)"
          :aria-invalid="state === 'error' ? 'true' : undefined"
          :placeholder="placeholderOf(i)"
          :disabled="isDisabled(i)"
          :data-part="i === 0 ? 'start' : 'end'"
          @click="setOpen(true, i)"
          @keydown="onKeydown($event, i)"
          @focus="emit('focus', $event)"
          @blur="onBlur($event, i)"
        />
      </template>
    </template>
    <template v-if="$slots.suffixIcon" #suffix><slot name="suffixIcon" /></template>
    <template #panel>
      <div v-if="ready" class="flex flex-col">
        <TimePanel ref="panel" :value="pending[active]" :format="format" :use12-hours="use12Hours" :hour-step="hourStep" :minute-step="minuteStep" :second-step="secondStep" @change="changeTime" />
        <div class="mt-2 flex items-center justify-end border-t border-border pt-2" data-part="footer">
          <button type="button" :class="[BUTTON, 'bg-primary text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50']" :disabled="!pending[active]" data-part="ok" @click="confirm">{{ t('ispa.datepicker.ok', 'OK') }}</button>
        </div>
      </div>
    </template>
  </PickerShell>
</template>
