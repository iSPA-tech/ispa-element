<!--
  What it does: Two pictures of the same size laid over each other, with a handle the visitor drags or moves with the arrow keys to see the before and the after.
  How to use it: props before, after, ratio, modelValue, beforeLabel, afterLabel, label; slots none; events update:modelValue, change.
  Footprint: fluid, height set by ratio; the box exists before the pictures arrive.
  Needs: none.
  Docs: https://element.ispa.tech/components/compare-slider
-->
<script setup lang="ts">
import { computed, ref, watch, type PropType } from 'vue'
import { clampPercent } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import { useRestored } from '../form-restored'

defineOptions({ name: 'ICompareSlider' })

type Picture = { src?: string; alt?: string }

const props = defineProps({
  /** The picture on the left of the divider: `{ src, alt }`. */
  before: { type: Object as PropType<Picture | null>, default: null },
  /** The picture on the right of the divider: `{ src, alt }`. */
  after: { type: Object as PropType<Picture | null>, default: null },
  /** Aspect ratio such as `16/9`. Required: the box needs its size before the pictures arrive. */
  ratio: { type: String, default: '' },
  /** The divider position, 0 to 100. Works with `v-model`. */
  modelValue: { type: [Number, String] as PropType<number | string>, default: 50 },
  /** Text of the left chip. Falls back to the string `ispa.compare-slider.before`. */
  beforeLabel: { type: String, default: '' },
  /** Text of the right chip. Falls back to the string `ispa.compare-slider.after`. */
  afterLabel: { type: String, default: '' },
  /** Accessible name of the slider. Falls back to the string `ispa.compare-slider.label`. */
  label: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'update:modelValue', value: number): void; (e: 'change', value: number): void }>()

const config = useIspaConfig()
const pos = ref(clampPercent(props.modelValue))
useRestored()
watch(() => props.modelValue, (next) => (pos.value = clampPercent(next)))

if (process.env.NODE_ENV !== 'production' && !props.ratio) {
  console.warn('[ispa-element] i-compare-slider needs a ratio such as 16/9: without it the page jumps when the pictures arrive.')
}

// `16/9` gives the pictures a width and a height to reserve their space with; a ratio that is not two whole numbers gives none.
const size = computed(() => {
  const [w, h] = props.ratio.split('/').map((part) => Number(part.trim()))
  return Number.isInteger(w) && Number.isInteger(h) && w! > 0 && h! > 0 ? { width: w, height: h } : {}
})
const beforeText = computed(() => props.beforeLabel || config.t('ispa.compare-slider.before', 'Before'))
const afterText = computed(() => props.afterLabel || config.t('ispa.compare-slider.after', 'After'))
const name = computed(() => props.label || config.t('ispa.compare-slider.label', 'Comparison position'))

// A chip fades when its side is (almost) fully covered.
const chip = 'pointer-events-none absolute top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white transition-opacity duration-fast motion-reduce:transition-none'
// "50% Before": the share of the before picture, in words.
const valueText = computed(() => config.t('ispa.compare-slider.value', '{value}% {label}').replace('{value}', String(pos.value)).replace('{label}', beforeText.value))

function onInput(event: Event) {
  pos.value = clampPercent((event.target as HTMLInputElement).value, pos.value)
  emit('update:modelValue', pos.value)
}
</script>

<template>
  <div
    class="i-compare-slider relative isolate block w-full select-none overflow-hidden"
    dir="ltr"
    :style="{ aspectRatio: /^\s*\d+(\.\d+)?(\s*\/\s*\d+(\.\d+)?)?\s*$/.test(ratio) ? ratio : undefined, '--pos': `${pos}%` }"
  >
    <img class="pointer-events-none absolute inset-0 size-full object-cover" :src="after?.src" :alt="after?.alt ?? ''" v-bind="size" loading="lazy" decoding="async" draggable="false" />
    <img
      class="pointer-events-none absolute inset-0 size-full object-cover"
      :src="before?.src"
      :alt="before?.alt ?? ''"
      v-bind="size"
      loading="lazy"
      decoding="async"
      draggable="false"
      style="clip-path: inset(0 calc(100% - var(--pos)) 0 0)"
    />
    <span :class="[chip, 'start-2', pos <= 10 ? 'opacity-0' : '']" data-part="chip">{{ beforeText }}</span>
    <span :class="[chip, 'end-2', pos >= 90 ? 'opacity-0' : '']" data-part="chip">{{ afterText }}</span>
    <input
      type="range"
      min="0"
      max="100"
      step="1"
      class="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none bg-transparent opacity-0 [&::-moz-range-thumb]:size-0 [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:size-0 [&::-webkit-slider-thumb]:appearance-none"
      :value="pos"
      :aria-label="name"
      :aria-valuetext="valueText"
      @input="onInput"
      @change="emit('change', pos)"
    />
    <span class="pointer-events-none absolute inset-y-0 left-(--pos) w-0.5 -translate-x-1/2 bg-white shadow-md" data-part="divider" aria-hidden="true" />
    <span
      class="pointer-events-none absolute top-1/2 left-(--pos) grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-700 shadow-lg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus"
      data-part="handle"
      aria-hidden="true"
    >
      <svg class="size-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M7.78 5.22a.75.75 0 010 1.06L4.06 10l3.72 3.72a.75.75 0 11-1.06 1.06l-4.25-4.25a.75.75 0 010-1.06l4.25-4.25a.75.75 0 011.06 0zm4.44 0a.75.75 0 011.06 0l4.25 4.25a.75.75 0 010 1.06l-4.25 4.25a.75.75 0 11-1.06-1.06L15.94 10l-3.72-3.72a.75.75 0 010-1.06z" clip-rule="evenodd" /></svg>
    </span>
  </div>
</template>
