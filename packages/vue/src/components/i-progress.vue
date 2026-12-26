<!--
  What it does: How far a task has come, as a line or a ring, with the percentage beside it.
  How to use it: props percent, type, status, showInfo, size, strokeColor; slots none; events none.
  Footprint: fluid, height 8px line, 6px small line, 120px circle, 80px small circle.
  Needs: none.
  Docs: https://element.ispa.tech/components/progress
-->
<script setup lang="ts">
import { progressRecipe, progressRingRecipe, recipeClasses } from '@ispa-tech/element-core'
import { computed, useAttrs } from 'vue'
import { useIspaConfig } from '../config'
import { STATUS_ICONS } from '../icons'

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

const value = computed(() => Math.min(100, Math.max(0, Number.isFinite(props.percent) ? props.percent : 0)))
const tone = computed(() => {
  if (Object.hasOwn(progressRecipe.variants.tone!, props.strokeColor)) return props.strokeColor
  if (props.status === 'exception') return 'danger'
  if (props.status === 'success' || value.value >= 100) return 'success'
  return 'primary'
})
// A failure is told by an icon and in words, not by the red fill alone.
const failed = computed(() => props.status === 'exception')
const classes = computed(() => recipeClasses(props.type === 'circle' ? progressRingRecipe : progressRecipe, { tone: tone.value, size: props.size, failed: failed.value }))
const label = computed(() => `${Math.round(value.value)}%`)
const valueText = computed(() => (failed.value ? config.t('ispa.progress.failed', '{percent}, failed').replace('{percent}', label.value) : undefined))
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
    class="i-progress"
    :class="classes.root"
    role="progressbar"
    :aria-valuenow="Math.round(value)"
    :aria-valuetext="valueText"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="name"
  >
    <svg :class="classes.parts.svg" viewBox="0 0 100 100" aria-hidden="true">
      <circle :class="classes.parts.track" cx="50" cy="50" :r="RADIUS" stroke-width="8" data-part="track" />
      <circle
        :class="classes.parts.bar"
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
    <span v-if="showInfo" :class="classes.parts.info" data-part="info"><svg v-if="failed" class="size-4 shrink-0 text-danger-mark" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="failed"><path fill-rule="evenodd" clip-rule="evenodd" :d="STATUS_ICONS.danger" /></svg>{{ label }}</span>
  </div>
  <div
    v-else
    class="i-progress"
    :class="classes.root"
    role="progressbar"
    :aria-valuenow="Math.round(value)"
    :aria-valuetext="valueText"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="name"
  >
    <div :class="classes.parts.track" data-part="track">
      <div
        :class="classes.parts.bar"
        :style="{ '--gap': gap }"
        data-part="bar"
      />
    </div>
    <span v-if="showInfo" :class="classes.parts.info" data-part="info"><svg v-if="failed" class="size-4 shrink-0 text-danger-mark" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="failed"><path fill-rule="evenodd" clip-rule="evenodd" :d="STATUS_ICONS.danger" /></svg>{{ label }}</span>
  </div>
</template>
