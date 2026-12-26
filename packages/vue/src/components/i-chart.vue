<!--
  What it does: Themed ApexCharts chart for dashboards (trend, bars, donut and spark) that takes its colours from the chart tokens.
  How to use it: props type, series, categories, palette, statusKeys, height, options, horizontal, firstSlot, loading, error; slots none; events retry.
  Footprint: fluid, min-width 0, height 260px plot for trend and bars, 280px donut (plus its legend), 32px spark.
  Needs: none.
  Docs: https://element.ispa.tech/components/chart
-->
<script lang="ts">
import type ApexCharts from 'apexcharts'

type ApexCtor = typeof ApexCharts

// apexcharts is an optional peer, loaded on first use and shared by every chart on the page.
let apexLoad: Promise<ApexCtor> | null = null
const loadApex = () =>
  (apexLoad ??= import('apexcharts').then(
    (m) => m.default,
    (error: unknown) => {
      apexLoad = null
      throw new Error('[ispa-element] i-chart needs the "apexcharts" package. Install it in the application.', { cause: error })
    },
  ))
</script>

<script setup lang="ts">
/**
 * Design-system wrapper around ApexCharts.
 *
 * Drives the `apexcharts` instance directly (not vue3-apexcharts, whose option watcher destroys a chart that has
 * not finished its async init when a parent re-renders early). Colours are read from CSS custom properties and
 * re-read when the theme attribute of `<html>` changes, so a theme switch recolours the chart.
 */
import { prefersReducedMotion } from '@ispa-tech/element-core'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type PropType } from 'vue'
import { buildChartOptions, mergeChartOptions, type ChartType } from '../charts/options'
import { readPalette, type ChartPalette } from '../charts/palette'
import { useIspaConfig } from '../config'
import IButton from './i-button.vue'

defineOptions({ name: 'IChart' })

const props = defineProps({
  /** Chart kind. */
  type: {
    type: String as PropType<ChartType>,
    default: 'trend',
    validator: (v: string) => ['trend', 'bars', 'donut', 'spark'].includes(v),
  },
  /** ApexCharts series (for donut: a flat number array). */
  series: { type: Array as PropType<unknown[]>, required: true },
  /** X axis categories. */
  categories: { type: Array as PropType<unknown[]>, default: () => [] },
  /** Colour palette: categorical slots or status colours. */
  palette: {
    type: String as PropType<'categorical' | 'status'>,
    default: 'categorical',
    validator: (v: string) => ['categorical', 'status'].includes(v),
  },
  /** Status keys aligned with `series` when palette is `status`. */
  statusKeys: { type: Array as PropType<string[]>, default: () => [] },
  /** Height override in px; defaults per type. */
  height: { type: Number as PropType<number | null>, default: null },
  /** ApexCharts options merged over the built ones (deep for plain objects; arrays replace). */
  options: { type: Object as PropType<Record<string, unknown>>, default: () => ({}) },
  /** Bars only: draw horizontal bars so long category names stay readable. */
  horizontal: { type: Boolean, default: false },
  /** Categorical slot (1-5) the first series takes, e.g. a one-series spark in another colour. */
  firstSlot: { type: Number, default: 1, validator: (v: number) => Number.isInteger(v) && v >= 1 && v <= 5 },
  /** The page is still fetching the data. */
  loading: { type: Boolean, default: false },
  /** The page could not fetch the data: `true`, or the message to show. The retry button emits `retry`. */
  error: { type: [Boolean, String], default: false },
})
const emit = defineEmits(['retry'])

const config = useIspaConfig()
const host = ref<HTMLElement | null>(null)
const colors = shallowRef<ChartPalette | null>(null)
let chart: ApexCharts | null = null
let observer: MutationObserver | null = null
let disposed = false
// Bumped for every render, so a render that was overtaken while the library loaded does nothing.
let renderId = 0

/** Nothing to draw: no series, series without points, or a donut of zeros. */
const empty = computed(() => {
  const series = props.series as unknown[]
  if (props.type === 'donut') return series.every((v) => !Number(v))
  return series.every((s) => {
    const data = (s as { data?: unknown } | null)?.data
    return Array.isArray(data) && data.length === 0
  })
})
/** The library or the drawing failed. */
const failed = ref(false)
const ready = ref(false)

// About one axis label for every 56px, so dates do not run into each other on a phone.
const width = ref(0)
const ticks = computed(() => (width.value ? Math.max(2, Math.floor(width.value / 56)) : 0))
let resizer: ResizeObserver | undefined

const refreshColors = () => {
  colors.value = readPalette()
}

/** Number of series (donut counts parts, which never show a legend anyway). */
const seriesCount = computed(() => (Array.isArray(props.series) ? props.series.length : 0))

const builtOptions = computed(() => {
  if (!colors.value) return null
  const built = buildChartOptions({
    type: props.type,
    palette: props.palette,
    colors: colors.value,
    statusKeys: props.statusKeys,
    categories: props.categories,
    height: props.height ?? undefined,
    seriesCount: seriesCount.value,
    locale: config.locale(),
    horizontal: props.horizontal,
    firstSlot: props.firstSlot,
  })
  if (props.type !== 'spark') {
    // The unset baseline is the brightest line of a dark plot.
    built.xaxis.axisBorder = { color: colors.value.grid }
    const count = props.categories.length
    if (ticks.value && !props.horizontal && count) {
      if (count > ticks.value) built.xaxis.tickAmount = ticks.value
      else {
        // Every category fits, so none is dropped.
        delete built.xaxis.tickAmount
        built.xaxis.labels.hideOverlappingLabels = false
      }
    }
  }
  // ApexCharts animates with its own timers, which the CSS reduced-motion clamp cannot reach.
  if (prefersReducedMotion()) built.chart.animations = { enabled: false }
  // A spark repeats a figure that the page states in text: it is decorative, so ApexCharts adds no role, no
  // label and no tab stop to it. Page options can switch this back on.
  if (props.type === 'spark') built.chart.accessibility = { enabled: false }
  return built
})

const mergedOptions = computed(() => (builtOptions.value ? mergeChartOptions(builtOptions.value, props.options) : null))
const resolvedHeight = computed(() => mergedOptions.value?.chart?.height ?? props.height ?? 0)

/** The donut's key, drawn here: ApexCharts' own carries no values. `options.legend.show` set to `false` turns it off. */
const legend = computed(() => {
  const built = mergedOptions.value
  if (props.type !== 'donut' || !built || empty.value) return []
  if ((props.options as { legend?: { show?: boolean } }).legend?.show !== undefined) return []
  const names = (built.labels ?? props.categories) as unknown[]
  const colorList = built.colors as string[]
  const format = new Intl.NumberFormat(config.locale())
  return names.map((name, i) => ({ name: String(name), value: format.format(Number(props.series[i] ?? 0)), color: colorList[i % colorList.length] }))
})

function clear() {
  chart?.destroy()
  chart = null
  ready.value = false
}

function retry() {
  if (props.error) emit('retry')
  failed.value = false
  void render()
}

/** Create the chart once the host element, the token colours and the library exist. */
async function render() {
  const id = ++renderId
  if (empty.value) return clear()
  try {
    const Apex = await loadApex()
    await nextTick()
    if (disposed || id !== renderId || !host.value || !mergedOptions.value) return
    clear()
    chart = new Apex(host.value, { ...mergedOptions.value, series: props.series as never })
    await chart.render()
    if (id === renderId) ready.value = true
  } catch (error) {
    if (disposed || id !== renderId) return
    failed.value = true
    console.error(error)
  }
}

onMounted(() => {
  refreshColors()
  if (typeof MutationObserver !== 'undefined') {
    // `class` carries `.dark`; `data-theme` is the tokens package's other theme switch.
    observer = new MutationObserver(refreshColors)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
  }
  if (typeof ResizeObserver !== 'undefined' && host.value) {
    resizer = new ResizeObserver(([entry]) => {
      // A hidden chart measures 0; it keeps the last width it had.
      if (entry && entry.contentRect.width) width.value = entry.contentRect.width
    })
    resizer.observe(host.value)
  }
  void render()
})

// Option changes (theme colours, categories) update the chart; a change of chart type rebuilds it.
watch(mergedOptions, (next, prev) => {
  if (!chart || !next) return
  if (prev && next.chart?.type === prev.chart?.type) {
    void chart.updateOptions({ ...next, series: props.series as never }, false, true)
  } else {
    void render()
  }
})
watch(
  () => props.series,
  (next) => {
    if (empty.value) clear()
    else if (chart) void chart.updateSeries(next as never, true)
    else {
      failed.value = false
      void render()
    }
  },
  { deep: true },
)

onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  observer = null
  resizer?.disconnect()
  chart?.destroy()
  chart = null
})
</script>

<template>
  <div class="i-chart min-w-0" :aria-hidden="type === 'spark' ? 'true' : undefined" :aria-busy="loading ? 'true' : undefined" data-testid="i-chart">
    <div class="relative" :style="{ minHeight: resolvedHeight + 'px' }">
      <div ref="host" class="min-w-0" :class="loading || error || failed || empty ? 'invisible' : ''" data-part="plot" />
      <div v-if="loading || (!error && !failed && !empty && !ready)" class="absolute inset-0 animate-pulse rounded-md bg-surface-sunken motion-reduce:animate-none" data-part="loading">
        <span class="sr-only">{{ config.t('ispa.chart.loading', 'Loading') }}</span>
      </div>
      <!-- A spark is decorative: its figure is stated in text beside it, so it stays blank. -->
      <template v-else-if="type !== 'spark'">
        <div v-if="error || failed" class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-sm text-ink-muted" role="alert" data-part="error">
          <span>{{ typeof error === 'string' && error ? error : config.t('ispa.chart.error', 'Could not load the chart') }}</span>
          <IButton size="sm" @click="retry">{{ config.t('ispa.chart.retry', 'Retry') }}</IButton>
        </div>
        <div v-else-if="empty" class="absolute inset-0 flex items-center justify-center text-sm text-ink-muted" data-part="empty">{{ config.t('ispa.chart.empty', 'No data') }}</div>
      </template>
    </div>
    <ul v-if="legend.length && !loading && !error && !failed" class="m-0 mt-2 flex list-none flex-wrap justify-center gap-x-4 gap-y-1 p-0 text-sm text-ink" data-part="legend">
      <li v-for="(item, i) in legend" :key="i" class="flex min-w-0 items-center gap-1.5">
        <span class="size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: item.color }" aria-hidden="true" />
        <span class="min-w-0 break-words text-ink-muted">{{ item.name }}</span>
        <span class="font-medium tabular-nums">{{ item.value }}</span>
      </li>
    </ul>
  </div>
</template>
