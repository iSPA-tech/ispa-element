<!--
  What it does: One bar split into labelled parts that shows how much of a limit is used, with a legend and a plain-words warning when the limit is near or reached.
  How to use it: props segments, max, unit, warnAt, label, locale; slots none; events none.
  Footprint: fluid, height about 24px for the title row, 8px for the track, then the legend and the status line.
  Needs: none.
  Docs: https://element.ispa.tech/components/usage-meter
-->
<script setup lang="ts">
import { recipeClasses, usageMeterRecipe } from '@ispa-tech/element-core'
import { computed, useId, type PropType } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IUsageMeter' })

type Segment = { label: string; value: number; color?: 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'neutral' }

const props = defineProps({
  /** The parts of the bar: `{ label, value, color? }`. */
  segments: { type: Array as PropType<Segment[]>, default: () => [] },
  /** The limit. */
  max: { type: Number, default: 100 },
  /** Written after the numbers, for example `GB`. */
  unit: { type: String, default: '' },
  /** The share of `max` from which the meter warns, 0 to 1. */
  warnAt: { type: Number, default: 0.8 },
  /** The name of the meter. */
  label: { type: String, default: '' },
  /** BCP 47 locale for the numbers; empty takes the app locale. */
  locale: { type: String, default: '' },
})

const config = useIspaConfig()
const id = useId()
const text = (key: string, fallback: string, vars: Record<string, string> = {}) =>
  Object.entries(vars).reduce((out, [name, value]) => out.replace(`{${name}}`, value), config.t(`ispa.usage-meter.${key}`, fallback))

const number = (n: unknown) => {
  const value = typeof n === 'string' && n.trim() !== '' ? Number(n) : n
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}
const parts = computed(() =>
  (Array.isArray(props.segments) ? props.segments : [])
    .filter((s) => s && typeof s === 'object')
    .map((s) => ({ label: String(s.label ?? ''), value: Math.max(0, number(s.value)), color: s.color && Object.hasOwn(usageMeterRecipe.variants.color!, s.color) ? s.color : '' })),
)
const total = computed(() => parts.value.reduce((sum, part) => sum + part.value, 0))
const limit = computed(() => Math.max(0, number(props.max)))
const warnAt = computed(() => (typeof props.warnAt === 'number' && Number.isFinite(props.warnAt) ? Math.min(1, Math.max(0, props.warnAt)) : 0.8))
// Past the limit (or with no limit) the shares are taken from the total, so the bar never runs past 100%.
const base = computed(() => Math.max(limit.value, total.value))
const state = computed<'normal' | 'warning' | 'danger'>(() => {
  if (total.value <= 0) return 'normal'
  if (limit.value <= 0 || total.value >= limit.value) return 'danger'
  return total.value / limit.value >= warnAt.value ? 'warning' : 'normal'
})
const fallbackColor = computed(() => (state.value === 'danger' ? 'danger' : state.value === 'warning' ? 'warning' : 'primary'))

const tag = computed(() => props.locale || config.locale())
const fmt = (n: number) => `${new Intl.NumberFormat(tag.value).format(n)}${props.unit ? ` ${props.unit}` : ''}`
const used = computed(() => text('used', '{used} of {max} used', { used: fmt(total.value), max: fmt(limit.value) }))
const note = computed(() => (state.value === 'danger' ? text('full', 'Limit reached') : state.value === 'warning' ? text('warning', 'Almost at the limit') : ''))
const bars = computed(() =>
  parts.value.map((part) => ({
    ...part,
    width: `${base.value > 0 ? Math.round((part.value / base.value) * 10000) / 100 : 0}%`,
    classes: recipeClasses(usageMeterRecipe, { color: part.color || fallbackColor.value, state: false }).parts,
    shown: fmt(part.value),
  })),
)
const classes = computed(() => recipeClasses(usageMeterRecipe, { color: false, state: state.value === 'danger' ? 'over' : state.value === 'warning' ? 'near' : 'normal' }))
const titleId = `${id}-title`
const usedId = `${id}-used`
</script>

<template>
  <div class="i-usage-meter" :class="classes.root" :data-state="state">
    <div :class="classes.parts.header">
      <span v-if="label" :id="titleId" :class="classes.parts.label" data-part="label">{{ label }}</span>
      <span :id="usedId" :class="classes.parts.used" data-part="used">{{ used }}</span>
    </div>
    <div
      :class="classes.parts.track"
      role="meter"
      aria-valuemin="0"
      :aria-valuemax="limit"
      :aria-valuenow="Math.min(total, limit)"
      :aria-valuetext="note ? `${used}. ${note}` : used"
      :aria-labelledby="label ? titleId : usedId"
      data-part="track"
    >
      <span
        v-for="(bar, index) in bars"
        :key="index"
        :class="bar.classes.segment"
        :style="{ width: bar.width }"
        data-part="segment"
      />
    </div>
    <ul v-if="bars.length" :class="classes.parts.legend" data-part="legend">
      <li v-for="(bar, index) in bars" :key="index" :class="classes.parts['legend-item']" data-part="legend-item">
        <span :class="bar.classes.swatch" data-part="swatch" aria-hidden="true" />
        <span :class="classes.parts['legend-label']" data-part="legend-label">{{ bar.label }}</span>
        <span :class="classes.parts['legend-value']" data-part="legend-value">{{ bar.shown }}</span>
      </li>
    </ul>
    <p
      v-if="note"
      :class="classes.parts.status"
      data-part="status"
    >
      <svg v-if="state === 'danger'" :class="classes.parts['status-icon']" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="status-icon"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clip-rule="evenodd" /></svg>
      <svg v-else :class="classes.parts['status-icon']" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="status-icon"><path fill-rule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd" /></svg>
      <span :class="classes.parts.note || undefined">{{ note }}</span>
    </p>
  </div>
</template>
