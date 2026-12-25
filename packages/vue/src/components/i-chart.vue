<!--
  What it does: Themed ApexCharts chart for dashboards (trend, bars, donut and spark) that takes its colours from the chart tokens.
  How to use it: props type, series, categories, palette, statusKeys, height, options, horizontal, firstSlot; slots none; events none.
  Footprint: fluid, min-width 0, height 260px trend and bars, 280px donut, 32px spark.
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
})

const config = useIspaConfig()
const host = ref<HTMLElement | null>(null)
const colors = shallowRef<ChartPalette | null>(null)
let chart: ApexCharts | null = null
let observer: MutationObserver | null = null
let disposed = false
// Bumped for every render, so a render that was overtaken while the library loaded does nothing.
let renderId = 0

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
  // ApexCharts animates with its own timers, which the CSS reduced-motion clamp cannot reach.
  if (prefersReducedMotion()) built.chart.animations = { enabled: false }
  // A spark repeats a figure that the page states in text: it is decorative, so ApexCharts adds no role, no
  // label and no tab stop to it. Page options can switch this back on.
  if (props.type === 'spark') built.chart.accessibility = { enabled: false }
  return built
})

const mergedOptions = computed(() => (builtOptions.value ? mergeChartOptions(builtOptions.value, props.options) : null))
const resolvedHeight = computed(() => mergedOptions.value?.chart?.height ?? props.height ?? 0)

/** Create the chart once the host element, the token colours and the library exist. */
async function render() {
  const id = ++renderId
  const Apex = await loadApex()
  await nextTick()
  if (disposed || id !== renderId || !host.value || !mergedOptions.value) return
  chart?.destroy()
  chart = new Apex(host.value, { ...mergedOptions.value, series: props.series as never })
  await chart.render()
}

onMounted(() => {
  refreshColors()
  if (typeof MutationObserver !== 'undefined') {
    // `class` carries `.dark`; `data-theme` is the tokens package's other theme switch.
    observer = new MutationObserver(refreshColors)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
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
    if (chart) void chart.updateSeries(next as never, true)
  },
  { deep: true },
)

onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  observer = null
  chart?.destroy()
  chart = null
})
</script>

<template>
  <div
    ref="host"
    class="i-chart min-w-0"
    :style="{ minHeight: resolvedHeight + 'px' }"
    :aria-hidden="type === 'spark' ? 'true' : undefined"
    data-testid="i-chart"
  />
</template>
