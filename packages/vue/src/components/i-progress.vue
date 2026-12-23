<!--
  What it does: How far a task has come, as a line or a ring, with the percentage beside it.
  How to use it: props percent, type, status, showInfo, size, strokeColor; slots none; events none.
  Footprint: fluid, height 8px line, 6px small line, 120px circle, 80px small circle.
  Needs: none.
  Docs: https://element.ispa.io/components/progress
-->
<script setup lang="ts">
import { computed, useAttrs } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IProgress' })

const props = defineProps({
  percent: { type: Number, default: 0 },
  type: { type: String, default: 'line' },
  status: { type: String, default: 'normal' },
  /** Show the percentage. */
  showInfo: { type: Boolean, default: true },
  size: { type: String, default: 'default' },
  /** A token name: primary, success, warning, danger or info. Anything else is ignored. */
  strokeColor: { type: String, default: '' },
})

const config = useIspaConfig()
const attrs = useAttrs()

// Literal class names so the Tailwind scanner finds them: the fill of the line, and the stroke of the circle.
const TONES: Record<string, { bar: string; ring: string }> = {
  primary: { bar: 'bg-primary', ring: 'stroke-primary' },
  success: { bar: 'bg-success', ring: 'stroke-success' },
  warning: { bar: 'bg-warning', ring: 'stroke-warning' },
  danger: { bar: 'bg-danger', ring: 'stroke-danger' },
  info: { bar: 'bg-info', ring: 'stroke-info' },
}

const value = computed(() => Math.min(100, Math.max(0, Number.isFinite(props.percent) ? props.percent : 0)))
const tone = computed(() => {
  if (Object.hasOwn(TONES, props.strokeColor)) return TONES[props.strokeColor]!
  if (props.status === 'exception') return TONES.danger!
  if (props.status === 'success' || value.value >= 100) return TONES.success!
  return TONES.primary!
})
const label = computed(() => `${Math.round(value.value)}%`)
// The line's fill is as wide as the track and slides back by the part not done, so a change animates `translate`,
// never `width` (expressive layer rule). The track clips it; RTL slides the other way.
const gap = computed(() => `${100 - value.value}%`)
// A page names the bar with aria-label; without one, the string does.
const name = computed(() => (attrs['aria-label'] || attrs['aria-labelledby'] ? undefined : config.t('ispa.progress.label', 'Progress')))

// The circle is drawn on a 100 by 100 view box: radius 46 leaves room for the 8px stroke.
const RADIUS = 46
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
</script>

<template>
  <div
    v-if="type === 'circle'"
    class="i-progress relative inline-grid place-items-center"
    :class="size === 'small' ? 'size-20' : 'size-30'"
    role="progressbar"
    :aria-valuenow="Math.round(value)"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="name"
  >
    <svg class="size-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
      <circle class="fill-none stroke-border" cx="50" cy="50" :r="RADIUS" stroke-width="8" data-part="track" />
      <circle
        class="fill-none transition-[stroke-dashoffset] duration-slow ease-smooth motion-reduce:transition-none"
        :class="tone.ring"
        cx="50"
        cy="50"
        :r="RADIUS"
        stroke-width="8"
        stroke-linecap="round"
        :stroke-dasharray="CIRCUMFERENCE"
        :style="{ strokeDashoffset: CIRCUMFERENCE * (1 - value / 100) }"
        data-part="bar"
      />
    </svg>
    <span v-if="showInfo" class="absolute font-medium text-ink tabular-nums" :class="size === 'small' ? 'text-sm' : 'text-xl'" data-part="info">{{ label }}</span>
  </div>
  <div
    v-else
    class="i-progress flex items-center gap-2"
    role="progressbar"
    :aria-valuenow="Math.round(value)"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="name"
  >
    <div class="min-w-0 flex-1 overflow-hidden rounded-full bg-border" :class="size === 'small' ? 'h-1.5' : 'h-2'" data-part="track">
      <div
        class="h-full w-full rounded-full -translate-x-(--gap) rtl:translate-x-(--gap) transition-[translate] duration-slow ease-smooth motion-reduce:transition-none"
        :class="tone.bar"
        :style="{ '--gap': gap }"
        data-part="bar"
      />
    </div>
    <span v-if="showInfo" class="w-10 shrink-0 text-right text-sm text-ink-muted tabular-nums" data-part="info">{{ label }}</span>
  </div>
</template>
