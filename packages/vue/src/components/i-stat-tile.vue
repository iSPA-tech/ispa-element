<!--
  What it does: Dashboard figure with a sentence-case label, a value with a muted unit, and an optional trend pill, meter, badge and small chart.
  How to use it: props label, description, as, value, delta, previous, reverse, format, fractionDigits, currency, compact, to, suffix, meter, badge, tone, loading, spark, sparkSlot, valueTone; slots description; events none.
  Footprint: fluid, min-width 0.
  Needs: icon, chart.
  Docs: https://element.ispa.tech/components/stat-tile
-->
<script setup lang="ts">
/**
 * Dashboard figure: sentence-case label, value with a muted unit, optional meter, trend pill and badge.
 * Neutral by default; colour appears only when the figure needs attention (a dot for warning/danger, the badge chip).
 * Inside `i-stat-strip` it drops its own border and radius. Colours come from design tokens only.
 */
import { formatStat, recipeClasses, safeHref, splitStatUnit, statDelta, statDeltaText, statTileRecipe } from '@ispa-tech/element-core'
import { computed, getCurrentInstance, inject, ref, useAttrs, type Component, type ComponentPublicInstance, type PropType } from 'vue'
import { useCountUp } from '../composables/count-up'
import { useExpressiveMotion } from '../composables/expressive'
import { useRouterLink } from '../composables/router-link'
import { useIspaConfig } from '../config'
import IIcon from './i-icon.vue'

defineOptions({ name: 'IStatTile' })

type Tone = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'processing' | 'error'

const props = defineProps({
  /** Tile caption, sentence case, up to two lines (clamped, with a tooltip). */
  label: { type: String, default: '' },
  /** Small text under the value; the `description` slot overrides it. */
  description: { type: String, default: '' },
  /** Force the root element, e.g. `button`. */
  as: { type: String, default: '' },
  /** Main figure. Non-numeric strings render as they are. */
  value: { type: [Number, String] as PropType<number | string | null>, default: 0 },
  /** Explicit change in percent; wins over `previous`. */
  delta: { type: Number as PropType<number | null>, default: null },
  /** Previous-period value; when `delta` is null and this is above 0, the change is derived from it. */
  previous: { type: Number as PropType<number | null>, default: null },
  /** "Lower is better": an increase gets the bad pill, a decrease the good pill. */
  reverse: { type: Boolean, default: false },
  /** How `value` is formatted. */
  format: {
    type: String as PropType<'number' | 'currency' | 'percent'>,
    default: 'number',
    validator: (v: string) => ['number', 'currency', 'percent'].includes(v),
  },
  /** Most decimals shown for a plain number (e.g. `1` for an average like 2.4); counts keep the default 0. */
  fractionDigits: { type: Number, default: 0 },
  /** ISO 4217 currency code used when `format` is `currency`. */
  currency: { type: String, default: 'VND' },
  /** Compact values from one million up (`192,9 Tr ₫`); the full value stays in the title attribute. */
  compact: { type: Boolean, default: true },
  /** Link target; renders the application's RouterLink, or an anchor without a router. */
  to: { type: [Object, String] as PropType<Record<string, unknown> | string | null>, default: null },
  /** Small muted text after the value, e.g. `/ 1.000`. */
  suffix: { type: String, default: '' },
  /** Fill of a thin meter under the value, 0-100; null hides it. */
  meter: { type: Number as PropType<number | null>, default: null },
  /** Short status chip under the value, coloured by `tone`. */
  badge: { type: String, default: '' },
  /** Meaning of the figure: warning/danger add a dot and colour the badge and meter; others stay neutral. `error` and `processing` are read as `danger` and `info`. */
  tone: {
    type: String as PropType<Tone>,
    default: 'default',
    validator: (v: string) => ['default', 'success', 'warning', 'danger', 'info', 'processing', 'error'].includes(v),
  },
  /** Show a skeleton instead of the value. */
  loading: { type: Boolean, default: false },
  /** Daily values of the period for a small chart under the value; drawn only when a point is above zero. */
  spark: { type: Array as PropType<number[] | null>, default: null },
  /** Chart colour slot (1 to 5, `--color-chart-N`) of the small chart. */
  sparkSlot: { type: Number, default: 1, validator: (v: number) => Number.isInteger(v) && v >= 1 && v <= 5 },
  /** Status colour of the value itself (published, pending, rejected...); a zero keeps the ink colour. */
  valueTone: {
    type: String as PropType<'' | 'success' | 'warning' | 'danger'>,
    default: '',
    validator: (v: string) => ['', 'success', 'warning', 'danger'].includes(v),
  },
})

const config = useIspaConfig()
const attrs = useAttrs()
const routerLink = useRouterLink()
// The chart is the one the application registered (the plugin registers IChart). It is looked up, not imported,
// so a tile without a spark never pulls the chart library in.
const chart = getCurrentInstance()?.appContext.components.IChart as Component | undefined

// Clickable without a target: a native button, so keyboard users can activate it.
const isButton = computed(
  () => !props.to && (props.as === 'button' || typeof attrs.onClick === 'function' || Array.isArray(attrs.onClick)),
)
const rootTag = computed(() => (props.to ? (routerLink ?? 'a') : isButton.value ? 'button' : 'div'))
const rootBindings = computed(() => {
  if (props.to) {
    if (routerLink) return { to: props.to }
    // Without a router only a string target can be an href.
    return { href: safeHref(props.to) }
  }
  return isButton.value ? { type: 'button' } : {}
})

/** True when rendered inside `i-stat-strip` (borderless cell). */
const inStrip = inject('iStatStrip', false)

/** A spark only when the series has a value above zero; the chart colours it from the slot and follows theme switches. */
const hasSpark = computed(() => !!chart && Array.isArray(props.spark) && props.spark.some((v) => Number(v) > 0))

const isZero = computed(() => numeric.value === 0)

/** Meter fill clamped to 0-100, or null when no meter is requested. */
const meterPercent = computed(() =>
  typeof props.meter === 'number' && Number.isFinite(props.meter) ? Math.min(100, Math.max(0, props.meter)) : null,
)

const localeTag = computed(() => config.locale())

/** The value as a number, or null when it is empty or not numeric (it then renders as it is). */
const numeric = computed(() => {
  if (props.value === null || props.value === '') return null
  const n = Number(props.value)
  return Number.isNaN(n) ? null : n
})

/** Format a number for the active locale; compact notation applies from one million up. */
function formatValue(n: number | null, compact: boolean): string {
  if (n === null) return String(props.value ?? '-')
  const { format, fractionDigits, currency } = props
  return formatStat(n, { locale: localeTag.value, format, fractionDigits, currency }, compact)
}

// Count-up on value change (never on first render). The root may be a component (RouterLink), so its element is
// taken from the instance. The value element is absent while the skeleton shows, so nothing counts then.
const rootRef = ref<HTMLElement | ComponentPublicInstance | null>(null)
const rootEl = computed(() => {
  const r = rootRef.value
  return r instanceof HTMLElement ? r : ((r?.$el as HTMLElement | undefined) ?? null)
})
const valueEl = ref<HTMLElement | null>(null)
// Under the expressive layer the figure also counts up once when the tile first scrolls into view.
const expressive = useExpressiveMotion(() => rootEl.value)
const { shown, animating } = useCountUp({
  intro: () => expressive.value,
  value: () => (numeric.value !== null && Number.isFinite(numeric.value) ? numeric.value : null),
  el: rootEl,
  duration: () => 'slow',
  enabled: () => !!valueEl.value,
})

/** Value at rest (compact when enabled); also what assistive technology gets during a count. */
const finalValue = computed(() => formatValue(numeric.value, props.compact))
/** Value on screen: the number in between while a count runs. */
const displayValue = computed(() =>
  animating.value && shown.value !== null ? formatValue(shown.value, props.compact) : finalValue.value,
)

/** Split the shown value into the figure and a muted unit (currency symbol or %). */
const valueParts = computed(() => splitStatUnit(displayValue.value))
/** Full, never-compacted value for the title attribute. */
const fullValue = computed(() => {
  const full = formatValue(numeric.value, false)
  return finalValue.value === full ? undefined : full
})

// The short figure is for the eyes: a screen reader hears the final or the full number.
const hideShort = computed(() => animating.value || fullValue.value !== undefined)

/** Effective change in percent: the `delta` prop, else derived from `previous`, else null. */
const effectiveDelta = computed(() => statDelta(numeric.value, props.delta, props.previous))

const deltaIcon = computed(() => {
  const d = effectiveDelta.value ?? 0
  return d > 0 ? 'arrow-up' : d < 0 ? 'arrow-down' : ''
})
// `delta-up`, `delta-down` and `delta-flat` are also classes on the pill.
const deltaKind = computed(() => {
  const d = effectiveDelta.value ?? 0
  if (d === 0) return 'delta-flat'
  return (props.reverse ? d < 0 : d > 0) ? 'delta-up' : 'delta-down'
})
const deltaText = computed(() => statDeltaText(effectiveDelta.value ?? 0, localeTag.value))

// Attention dot beside the label: only for figures that need someone. A zero count is never a warning: pages often
// derive the tone from a threshold that a 0 also matches.
const tone = computed(() => (props.tone === 'error' ? 'danger' : props.tone === 'processing' ? 'info' : props.tone))
const hasDot = computed(() => !isZero.value && (tone.value === 'warning' || tone.value === 'danger'))
const interactive = computed(() => !!props.to || isButton.value)
const hasDelta = computed(() => props.delta !== null || props.previous !== null)

const classes = computed(() =>
  recipeClasses(statTileRecipe, {
    frame: inStrip ? 'cell' : 'card',
    element: props.to ? 'link' : isButton.value ? 'button' : 'static',
    tone: tone.value,
    value: !props.valueTone || isZero.value ? 'ink' : `value-${props.valueTone}`,
    delta: deltaKind.value,
  }),
)
</script>

<template>
  <component
    :is="rootTag"
    ref="rootRef"
    v-bind="rootBindings"
    class="i-stat-tile"
    :class="classes.root"
    :data-tone="tone"
    data-testid="stat-tile"
  >
    <!-- Label: sentence case, up to two lines; a dot only when the value needs attention (warning/danger). -->
    <div :class="classes.parts.head">
      <span v-if="hasDot" :class="classes.parts.dot" data-testid="stat-tile-dot" />
      <span :class="classes.parts.label" :title="label">{{ label }}</span>
      <svg v-if="interactive" :class="classes.parts.go" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-testid="stat-tile-go"><path fill-rule="evenodd" clip-rule="evenodd" d="M8.22 5.22a.75.75 0 011.06 0l4.25 4.25a.75.75 0 010 1.06l-4.25 4.25a.75.75 0 01-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 010-1.06z" /></svg>
    </div>
    <div v-if="loading" :class="classes.parts.skeleton || undefined" data-testid="stat-tile-skeleton" aria-busy="true">
      <!-- motion-reduce: an endless pulse never settles under the tokens clamp; the block is static there. -->
      <div :class="classes.parts['skeleton-block']" />
    </div>
    <template v-if="loading">
      <div v-if="hasDelta" :class="classes.parts['skeleton-delta']" data-testid="stat-tile-skeleton-delta" />
      <div v-if="spark" :class="classes.parts['skeleton-spark']" data-testid="stat-tile-skeleton-spark" />
      <div v-if="meter !== null" :class="classes.parts['skeleton-meter']" data-testid="stat-tile-skeleton-meter" />
      <div v-if="badge" :class="classes.parts['skeleton-badge']" data-testid="stat-tile-skeleton-badge" />
    </template>
    <template v-else>
      <div :class="classes.parts.row">
        <!-- While a count runs, the visible parts are hidden from assistive technology and the last span holds the final text. -->
        <span ref="valueEl" :class="classes.parts.value" :title="fullValue" :tabindex="fullValue && !interactive ? 0 : undefined" data-testid="stat-tile-value">
          <span
            v-if="valueParts.unit && valueParts.before"
            :class="classes.parts['unit-before']"
            :aria-hidden="hideShort ? 'true' : undefined"
            >{{ valueParts.unit }}</span
          >
          <span
            :class="classes.parts.figure"
            :aria-hidden="hideShort ? 'true' : undefined"
            >{{ valueParts.main }}</span
          >
          <span
            v-if="valueParts.unit && !valueParts.before"
            :class="classes.parts.unit"
            :aria-hidden="hideShort ? 'true' : undefined"
            >{{ valueParts.unit }}</span
          >
          <span v-if="animating" :class="classes.parts.final" data-testid="stat-tile-value-final">{{ finalValue }}</span>
          <template v-else-if="fullValue">
            <span :class="classes.parts.final" data-testid="stat-tile-value-full">{{ fullValue }}</span>
            <span :class="classes.parts.exact" aria-hidden="true" data-testid="stat-tile-value-exact">{{ fullValue }}</span>
          </template>
        </span>
        <span v-if="suffix" :class="classes.parts.suffix" data-testid="stat-tile-suffix">{{ suffix }}</span>
        <span
          v-if="effectiveDelta !== null"
          :class="[classes.parts.delta, deltaKind]"
          data-testid="stat-tile-delta"
        >
          <IIcon v-if="deltaIcon" :icon="deltaIcon" :class="classes.parts['delta-icon']" aria-hidden="true" />
          {{ deltaText }}
        </span>
      </div>
      <!-- Small chart of the period, only when a point is above zero (an all-zero line says nothing). -->
      <component
        :is="chart"
        v-if="hasSpark"
        type="spark"
        data-testid="stat-tile-spark"
        :series="[{ name: label, data: spark }]"
        :first-slot="sparkSlot"
      />
      <div v-if="meterPercent !== null" :class="classes.parts.meter" data-testid="stat-tile-meter">
        <span :class="classes.parts.fill" :style="{ width: meterPercent + '%' }" />
      </div>
      <span v-if="badge" :class="classes.parts.badge" data-testid="stat-tile-badge">{{ badge }}</span>
    </template>
    <div v-if="description || $slots.description" :class="classes.parts.description" data-testid="stat-tile-description">
      <slot name="description">{{ description }}</slot>
    </div>
  </component>
</template>
