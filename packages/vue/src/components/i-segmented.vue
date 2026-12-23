<!--
  What it does: Switch between two to five options, with an indicator that slides to the chosen one.
  How to use it: props modelValue, options, size, ariaLabel; slots none; events update:modelValue, change.
  Footprint: fixed, height 28px sm, 36px md.
  Needs: none.
  Docs: https://element.ispa.io/components/segmented
-->
<script setup lang="ts">
import { measureIndicator, moveIndicator, observeIndicator, rovingKeys, type IndicatorBox, type IndicatorMeasure } from '@ispa-tech/element-core'
import { computed, nextTick, onBeforeUnmount, onMounted, watch, watchEffect, type PropType } from 'vue'

defineOptions({ name: 'ISegmented' })

type Value = string | number
type Option = { label: string; value: Value; disabled?: boolean }

const props = defineProps({
  modelValue: { type: [String, Number] as PropType<Value | null>, default: null },
  /** Two to five options. */
  options: { type: Array as PropType<Option[]>, default: () => [] },
  size: { type: String, default: 'md' },
  /** Name of the group for assistive technology. */
  ariaLabel: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'change'])

// Literal class names so the Tailwind scanner finds them.
// The track padding plus the option height give the footprint: 28px sm and 36px md, as i-button sm and md, so a
// group sits level with the buttons beside it.
const SIZES: Record<string, { track: string; indicator: string; option: string }> = {
  sm: { track: 'p-0.5', indicator: 'inset-y-0.5', option: 'h-6 px-2.5 text-xs' },
  md: { track: 'p-1', indicator: 'inset-y-1', option: 'h-7 px-3 text-sm' },
}
const sizeClass = computed(() => SIZES[props.size] ?? SIZES.md!)

const selected = computed(() => props.modelValue === null ? -1 : props.options.findIndex((o) => String(o.value) === String(props.modelValue)))
// Values compare as text (a value from the address bar or from markup is a string); the events carry the option's own value.
// One tab stop: the chosen option, or the first enabled one when nothing is chosen.
const tabStop = computed(() => (selected.value >= 0 ? selected.value : props.options.findIndex((o) => !o.disabled)))

// DOM nodes and the observer live in plain variables, not in reactive state: a proxied node or observer breaks
// native method calls, and none of this needs to trigger a render.
let track: HTMLElement | null = null
let indicator: HTMLElement | null = null
let stopObserving: (() => void) | null = null
let frame = 0
// Where the indicator was last put: the start of the next move.
let last: IndicatorBox | null = null
// Stable ref functions: an inline one is a new function on every render, so Vue would clear and set the node
// again on each update, and a post-flush watcher could run in between and find it missing.
const setTrack = (el: unknown) => {
  track = el as HTMLElement | null
}
const setIndicator = (el: unknown) => {
  indicator = el as HTMLElement | null
}

const radios = () => Array.from(track?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])
const activeOption = () => radios()[selected.value] ?? null

function apply(measure: IndicatorMeasure | null) {
  if (!indicator) return
  indicator.hidden = !measure
  if (!measure) {
    last = null
    return
  }
  // Translate and scale only: the width changes at once and the scale plays the change (expressive layer rule).
  const next = { offset: measure.x, size: measure.width }
  moveIndicator(indicator, last, next, { offset: '--x', size: '--w', scale: '--sx' })
  last = next
}
function place() {
  const active = track && activeOption()
  if (!track || !active) return apply(null)
  // The indicator scrolls with the options, so the group's own sideways scroll is added back.
  const measure = measureIndicator(track, active)
  apply({ x: measure.x + track.scrollLeft, width: measure.width })
}

onMounted(() => {
  if (!track) return
  // The observer tells us when to measure; place() does the measuring, because it also knows the scroll offset.
  stopObserving = observeIndicator(track, activeOption, place)
  // The first placement has no transition; later moves do.
  frame = requestAnimationFrame(() => indicator?.setAttribute('data-ready', ''))
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  stopObserving?.()
  stopObserving = null
  track = null
  indicator = null
})
// After the DOM has the new selection or the new labels.
watch([selected, () => props.options], place, { flush: 'post' })

if (process.env.NODE_ENV !== 'production') {
  watchEffect(() => {
    const count = props.options.length
    if (count < 2 || count > 5) console.warn(`[ispa-element] i-segmented is meant for 2 to 5 options; it received ${count}.`)
  })
}

function select(index: number, focus = false) {
  const option = props.options[index]
  if (!option || option.disabled) return
  if (index !== selected.value) {
    emit('update:modelValue', option.value)
    emit('change', option.value)
  }
  if (focus) void nextTick(() => radios()[index]?.focus())
}

function onKeydown(event: KeyboardEvent, index: number) {
  const count = props.options.length
  let next = rovingKeys(event, index, count)
  if (next === null) return
  event.preventDefault()
  // Disabled options are skipped in the direction of travel; Home looks forward and End looks back.
  const step = ['ArrowRight', 'ArrowDown', 'Home'].includes(event.key) ? 1 : -1
  for (let tries = 0; tries < count && props.options[next]?.disabled; tries++) next = (next + step + count) % count
  select(next, true)
}
</script>

<template>
  <div
    :ref="setTrack"
    class="i-segmented relative inline-flex max-w-full overflow-x-auto rounded-lg bg-surface-sunken inset-ring inset-ring-border"
    :class="sizeClass.track"
    role="radiogroup"
    :aria-label="ariaLabel || undefined"
  >
    <span
      :ref="setIndicator"
      class="pointer-events-none absolute left-0 w-(--w) origin-left translate-x-(--x) scale-x-(--sx) rounded-md bg-surface shadow-xs data-ready:transition-[translate,scale] duration-base ease-selection motion-reduce:transition-none"
      :class="sizeClass.indicator"
      aria-hidden="true"
      hidden
      data-part="indicator"
    />
    <button
      v-for="(option, index) in options"
      :key="option.value"
      type="button"
      role="radio"
      class="relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md font-medium whitespace-nowrap text-ink-muted transition-colors duration-base ease-standard motion-reduce:transition-none hover:text-ink aria-checked:text-ink aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:text-ink-muted"
      :class="sizeClass.option"
      :aria-checked="index === selected ? 'true' : 'false'"
      :aria-disabled="option.disabled ? 'true' : undefined"
      :tabindex="index === tabStop ? 0 : -1"
      @click="select(index)"
      @keydown="onKeydown($event, index)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
