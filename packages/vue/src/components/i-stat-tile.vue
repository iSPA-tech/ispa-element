<!--
  What it does: Dashboard figure with a sentence-case label, a value with a muted unit, and an optional trend pill, meter, badge and small chart.
  How to use it: props label, description, as, value, delta, previous, reverse, format, fractionDigits, currency, compact, to, suffix, meter, badge, tone, loading, spark, sparkSlot, valueTone; slots description; events none.
  Footprint: fluid, min-width 0.
  Needs: icon, chart.
  Docs: https://element.ispa.io/components/stat-tile
-->
<script setup lang="ts">
/**
 * Dashboard figure: sentence-case label, value with a muted unit, optional meter, trend pill and badge.
 * Neutral by default; colour appears only when the figure needs attention (a dot for warning/danger, the badge chip).
 * Inside `i-stat-strip` it drops its own border and radius. Colours come from design tokens only.
 */
import { safeHref } from '@ispa-tech/element-core'
import { computed, getCurrentInstance, inject, ref, useAttrs, type Component, type ComponentPublicInstance, type PropType } from 'vue'
import { useCountUp } from '../composables/count-up'
import { useExpressiveMotion } from '../composables/expressive'
import { useRouterLink } from '../composables/router-link'
import { useIspaConfig } from '../config'
import IIcon from './i-icon.vue'

defineOptions({ name: 'IStatTile' })

type Tone = 'default' | 'success' | 'warning' | 'danger' | 'info'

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
  /** Meaning of the figure: warning/danger add a dot and colour the badge and meter; others stay neutral. */
  tone: {
    type: String as PropType<Tone>,
    default: 'default',
    validator: (v: string) => ['default', 'success', 'warning', 'danger', 'info'].includes(v),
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
const valueToneClass = computed(() => {
  if (!props.valueTone || isZero.value) return ''
  return { success: 'text-success-ink', warning: 'text-warning-ink', danger: 'text-danger-ink' }[props.valueTone] || ''
})

// Attention dot beside the label: only for figures that need someone. A zero count is never a warning: pages often
// derive the tone from a threshold that a 0 also matches.
const dotClass = computed(() =>
  isZero.value ? '' : ({ warning: 'bg-warning', danger: 'bg-danger' } as Record<string, string>)[props.tone] || '',
)
const badgeClass = computed(
  () =>
    (
      {
        success: 'bg-success-soft text-success-ink',
        warning: 'bg-warning-soft text-warning-ink',
        danger: 'bg-danger-soft text-danger-ink',
        info: 'bg-info-soft text-info-ink',
      } as Record<string, string>
    )[props.tone] || 'bg-surface-sunken text-ink-muted',
)
/** Meter fill clamped to 0-100, or null when no meter is requested. */
const meterPercent = computed(() =>
  typeof props.meter === 'number' && Number.isFinite(props.meter) ? Math.min(100, Math.max(0, props.meter)) : null,
)
const meterClass = computed(
  () => ({ warning: 'bg-warning', danger: 'bg-danger' } as Record<string, string>)[props.tone] || 'bg-primary',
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
  if (props.format === 'percent') {
    return new Intl.NumberFormat(localeTag.value, { maximumFractionDigits: 1 }).format(n) + '%'
  }
  const useCompact = compact && Math.abs(n) >= 1_000_000
  const options: Intl.NumberFormatOptions = useCompact
    ? { notation: 'compact', maximumFractionDigits: 1 }
    : { maximumFractionDigits: props.format === 'number' ? props.fractionDigits : 0 }
  if (props.format === 'currency') {
    return new Intl.NumberFormat(localeTag.value, { style: 'currency', currency: props.currency, ...options }).format(n)
  }
  return new Intl.NumberFormat(localeTag.value, options).format(n)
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
const valueParts = computed(() => {
  const text = displayValue.value
  const match = text.match(/^(.*?)\s*(₫|%|VND|đ)$/u) || text.match(/^(₫|\$|€)\s*(.*)$/u)
  if (!match) return { main: text, unit: '' }
  return /^(₫|\$|€)$/u.test(match[1]!) ? { main: match[2]!, unit: match[1]! } : { main: match[1]!, unit: match[2]! }
})
/** Full, never-compacted value for the title attribute. */
const fullValue = computed(() => {
  const full = formatValue(numeric.value, false)
  return finalValue.value === full ? undefined : full
})

/** Effective change in percent: the `delta` prop, else derived from `previous`, else null. */
const effectiveDelta = computed(() => {
  // Rounded to the one decimal shown first, so a change that reads 0% has no sign, arrow or colour.
  const round = (n: number) => (Math.sign(n) * Math.round(Math.abs(n) * 10)) / 10
  if (typeof props.delta === 'number' && Number.isFinite(props.delta)) return round(props.delta)
  const current = numeric.value
  if (typeof props.previous === 'number' && Number.isFinite(props.previous) && props.previous > 0 && current !== null && Number.isFinite(current)) {
    return round(((current - props.previous) / props.previous) * 100)
  }
  return null
})

const deltaIcon = computed(() => {
  const d = effectiveDelta.value ?? 0
  return d > 0 ? 'arrow-up' : d < 0 ? 'arrow-down' : ''
})
const deltaClass = computed(() => {
  const d = effectiveDelta.value ?? 0
  if (d === 0) return 'bg-surface-sunken text-ink-muted delta-flat'
  const good = props.reverse ? d < 0 : d > 0
  return good ? 'bg-success-soft text-success-ink delta-up' : 'bg-danger-soft text-danger-ink delta-down'
})
const deltaText = computed(() => {
  const d = effectiveDelta.value ?? 0
  const sign = d > 0 ? '+' : d < 0 ? '-' : ''
  return `${sign}${new Intl.NumberFormat(localeTag.value, { maximumFractionDigits: 1 }).format(Math.abs(d))}%`
})
</script>

<template>
  <component
    :is="rootTag"
    ref="rootRef"
    v-bind="rootBindings"
    class="i-stat-tile flex min-w-0 flex-col gap-1.5 bg-surface p-3.5 no-underline"
    :class="[
      inStrip ? 'rounded-none shadow-[1px_0_0_0_var(--color-border),0_1px_0_0_var(--color-border)]' : 'rounded-lg border border-border',
      to || isButton ? 'hover:bg-surface-hover transition-colors' : '',
      isButton ? 'w-full text-left cursor-pointer' : '',
    ]"
    :data-tone="tone"
    data-testid="stat-tile"
  >
    <!-- Label: sentence case, up to two lines; a dot only when the value needs attention (warning/danger). -->
    <div class="flex min-w-0 items-start gap-1.5">
      <span v-if="dotClass" class="mt-[7px] size-1.5 shrink-0 rounded-full" :class="dotClass" data-testid="stat-tile-dot" />
      <span class="line-clamp-2 text-[13px] leading-5 text-ink-muted" :title="label">{{ label }}</span>
    </div>
    <div v-if="loading" data-testid="stat-tile-skeleton" aria-busy="true">
      <!-- motion-reduce: an endless pulse never settles under the tokens clamp; the block is static there. -->
      <div class="h-7 w-20 rounded-sm bg-surface-sunken animate-pulse motion-reduce:animate-none" />
    </div>
    <template v-else>
      <div class="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
        <!-- While a count runs, the visible parts are hidden from assistive technology and the last span holds the final text. -->
        <span ref="valueEl" class="tabular-nums" :title="fullValue" data-testid="stat-tile-value">
          <span
            class="text-2xl font-semibold leading-tight"
            :class="valueToneClass || 'text-ink'"
            :aria-hidden="animating ? 'true' : undefined"
            >{{ valueParts.main }}</span
          >
          <span
            v-if="valueParts.unit"
            class="ml-0.5 text-sm font-medium text-ink-muted"
            :aria-hidden="animating ? 'true' : undefined"
            >{{ valueParts.unit }}</span
          >
          <span v-if="animating" class="sr-only" data-testid="stat-tile-value-final">{{ finalValue }}</span>
        </span>
        <span v-if="suffix" class="text-sm font-medium text-ink-faint tabular-nums" data-testid="stat-tile-suffix">{{ suffix }}</span>
        <span
          v-if="effectiveDelta !== null"
          class="inline-flex items-center gap-0.5 rounded-sm px-1 py-px text-xs font-medium tabular-nums"
          :class="deltaClass"
          data-testid="stat-tile-delta"
        >
          <IIcon v-if="deltaIcon" :icon="deltaIcon" class="size-3 shrink-0" aria-hidden="true" />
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
      <div v-if="meterPercent !== null" class="h-1 overflow-hidden rounded-full bg-border" data-testid="stat-tile-meter">
        <span class="block h-full rounded-full" :class="meterClass" :style="{ width: meterPercent + '%' }" />
      </div>
      <span v-if="badge" class="self-start rounded-full px-2 py-px text-xs font-medium" :class="badgeClass" data-testid="stat-tile-badge">{{ badge }}</span>
    </template>
    <div v-if="description || $slots.description" class="text-xs leading-5 text-ink-faint" data-testid="stat-tile-description">
      <slot name="description">{{ description }}</slot>
    </div>
  </component>
</template>
