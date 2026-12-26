<!--
  What it does: Switch between two to five options, with an indicator that slides to the chosen one.
  How to use it: props modelValue, options, size, ariaLabel; slots none; events update:modelValue, change.
  Footprint: fixed, height 24px xs, 28px sm (compact), 32px base (default), 36px md, 40px lg, from the --control-h tokens.
  Needs: none.
  Docs: https://element.ispa.tech/components/segmented
-->
<script setup lang="ts">
import { measureIndicator, moveIndicator, observeIndicator, recipeClasses, rovingKeys, segmentedRecipe, type IndicatorBox, type IndicatorMeasure } from '@ispa-tech/element-core'
import { computed, nextTick, onBeforeUnmount, onMounted, watch, watchEffect, type PropType } from 'vue'
import { useFormField } from '../form-field'

// Page attributes are bound by hand, so an `aria-describedby` of the page and the message of the form item are joined.
defineOptions({ name: 'ISegmented', inheritAttrs: false })

type Value = string | number
type Option = { label: string; value: Value; disabled?: boolean }

const props = defineProps({
  modelValue: { type: [String, Number] as PropType<Value | null>, default: null },
  /** Two to five options. */
  options: { type: Array as PropType<Option[]>, default: () => [] },
  /** `xs`, `sm`, `base`, `md` or `lg`. */
  size: { type: String, default: 'base' },
  /** Name of the group for assistive technology. */
  ariaLabel: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'change'])
const field = useFormField()

const classes = computed(() => recipeClasses(segmentedRecipe, { size: props.size }))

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
// A side with more options behind it fades out, so a cut option reads as "scroll for more".
const FADE =
  'data-[fade=end]:[mask-image:linear-gradient(to_right,#000_calc(100%-2rem),transparent)] ' +
  'data-[fade=start]:[mask-image:linear-gradient(to_left,#000_calc(100%-2rem),transparent)] ' +
  'data-[fade=both]:[mask-image:linear-gradient(to_right,transparent,#000_2rem,#000_calc(100%-2rem),transparent)]'
function fade() {
  if (!track) return
  const start = track.scrollLeft > 1
  const end = track.scrollLeft + track.clientWidth < track.scrollWidth - 1
  if (start || end) track.setAttribute('data-fade', start && end ? 'both' : start ? 'start' : 'end')
  else track.removeAttribute('data-fade')
}
/** Scroll the row, never the page, until the chosen option is whole. */
function reveal() {
  const active = track && activeOption()
  if (!track || !active) return
  const right = active.offsetLeft + active.offsetWidth
  if (active.offsetLeft < track.scrollLeft) track.scrollLeft = active.offsetLeft
  else if (right > track.scrollLeft + track.clientWidth) track.scrollLeft = right - track.clientWidth
}
function place() {
  fade()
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
  reveal()
  fade()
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
watch([selected, () => props.options], () => {
  reveal()
  place()
}, { flush: 'post' })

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
    field.onFieldChange()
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
    class="i-segmented"
    :class="[classes.root, FADE, field.invalid() ? 'ring-1 ring-danger' : null]"
    role="radiogroup"
    :aria-label="ariaLabel || undefined"
    :aria-invalid="field.invalid()"
    :aria-required="field.required()"
    v-bind="$attrs"
    :aria-labelledby="field.labelledBy(ariaLabel ? { ...$attrs, 'aria-label': ariaLabel } : $attrs)"
    :aria-describedby="field.describedBy($attrs['aria-describedby'])"
    @focusout="field.onFocusout"
    @scroll.passive="fade"
  >
    <span
      :ref="setIndicator"
      :class="classes.parts.indicator"
      aria-hidden="true"
      hidden
      data-part="indicator"
    />
    <button
      v-for="(option, index) in options"
      :key="option.value"
      type="button"
      role="radio"
      :class="classes.parts.option"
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
