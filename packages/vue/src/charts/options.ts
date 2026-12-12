import type { ChartPalette } from './palette'

/**
 * Pure helpers that turn the chart palette into ApexCharts options. No Vue, no DOM.
 * Palette rules: categorical series use the fixed chart slots in order; the status palette is only for
 * series that really are statuses (success / warning / danger / info).
 */

export type ChartType = 'trend' | 'bars' | 'donut' | 'spark'

export type ChartOptionsConfig = {
  type?: ChartType
  /** Colour palette, default categorical. */
  palette?: 'categorical' | 'status'
  /** Resolved colours, from `readPalette()`. */
  colors?: Partial<ChartPalette>
  /** Status key per series when palette is `status`. */
  statusKeys?: string[]
  /** X axis categories. */
  categories?: unknown[]
  /** Height override in px. */
  height?: number
  /** Number of series (the legend shows from 2). */
  seriesCount?: number
  /** BCP 47 locale tag for numbers on the value axis and in tooltips. */
  locale?: string
  /** Bars only: horizontal bars with the category names on the left. */
  horizontal?: boolean
  /** Categorical slot (1-5) the first series takes; later series follow in order. */
  firstSlot?: number
}

/** ApexCharts options as built here. Loosely typed: the object is handed to ApexCharts as it is. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BuiltChartOptions = Record<string, any>

/** Default chart heights by chart type. */
const DEFAULT_HEIGHTS: Record<ChartType, number> = { trend: 260, bars: 260, donut: 280, spark: 32 }

export function buildChartOptions({
  type = 'trend',
  palette = 'categorical',
  colors = {},
  statusKeys = [],
  categories,
  height,
  seriesCount = 1,
  locale = 'en-US',
  firstSlot = 1,
  horizontal = false,
}: ChartOptionsConfig = {}): BuiltChartOptions {
  const status: Record<string, string> = colors.status || {}
  const surfaceColor = colors.surface
  const gridColor = colors.grid
  const axisColor = colors.axis
  // Text drawn inside the chart (donut centre) follows the theme like the axis labels do.
  const inkColor = colors.ink || axisColor
  const nf = new Intl.NumberFormat(locale)
  const fmt = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? nf.format(v) : v)

  const categorical = colors.categorical || []
  const start = Math.min(Math.max(Math.trunc(firstSlot) || 1, 1), categorical.length || 1) - 1
  const seriesColors =
    palette === 'status' ? statusKeys.map((key) => status[key]) : [...categorical.slice(start), ...categorical.slice(0, start)]

  const options: BuiltChartOptions = {
    chart: {
      type: 'area',
      height: height ?? DEFAULT_HEIGHTS[type] ?? DEFAULT_HEIGHTS.trend,
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: 'inherit',
      animations: { enabled: true, speed: 200 },
    },
    colors: seriesColors,
    grid: { borderColor: gridColor, strokeDashArray: 3 },
    xaxis: {
      labels: { rotate: 0, hideOverlappingLabels: true, style: { colors: axisColor } },
      axisTicks: { show: false },
    },
    yaxis: { min: 0, forceNiceScale: true, decimalsInFloat: 0, labels: { style: { colors: axisColor }, formatter: fmt } },
    tooltip: { shared: true, intersect: false, y: { formatter: fmt } },
    legend: { show: seriesCount >= 2, position: 'top', horizontalAlign: 'left', labels: { colors: axisColor } },
    dataLabels: { enabled: false },
  }

  if (Array.isArray(categories) && categories.length) {
    options.xaxis.categories = categories
    // Long date ranges: about eight labels instead of one per day, so they do not run into each other.
    if (categories.length > 10 && !horizontal) options.xaxis.tickAmount = 8
  }

  if (type === 'trend') {
    options.chart.type = 'area'
    options.stroke = { curve: 'smooth', width: 2 }
    options.fill = { type: 'gradient', gradient: { opacityFrom: 0.25, opacityTo: 0.02 } }
    options.markers = { size: 0, hover: { size: 5 } }
  } else if (type === 'bars') {
    options.chart.type = 'bar'
    // Horizontal bars keep long category names (people, periods) readable on the value axis side.
    options.plotOptions = horizontal
      ? { bar: { horizontal: true, barHeight: '60%', borderRadius: 2, borderRadiusApplication: 'end' } }
      : { bar: { columnWidth: '70%', borderRadius: 2, borderRadiusApplication: 'end' } }
    options.stroke = { width: 2, colors: [surfaceColor] }
    if (horizontal) {
      // ApexCharts swaps the axes for horizontal bars: `yaxis` still scales the values, `xaxis` labels them.
      // Counts: a value axis of 0.2, 0.4 … reads as nonsense, so fractional ticks get no label.
      options.xaxis.labels.formatter = (v: unknown) =>
        Number.isFinite(Number(v)) && !Number.isInteger(Number(v)) ? '' : fmt(Number.isFinite(Number(v)) ? Number(v) : v)
      options.yaxis = { min: 0, forceNiceScale: true, decimalsInFloat: 0, labels: { style: { colors: axisColor }, maxWidth: 160 } }
    }
  } else if (type === 'donut') {
    options.chart.type = 'donut'
    options.legend.show = false
    options.stroke = { width: 2, colors: [surfaceColor] }
    options.plotOptions = {
      pie: {
        donut: {
          size: '70%',
          labels: { name: { color: axisColor }, value: { color: inkColor }, total: { color: axisColor } },
        },
      },
    }
    options.tooltip = { shared: false, intersect: true, y: { formatter: fmt } }
  } else if (type === 'spark') {
    options.chart.type = 'area'
    options.chart.sparkline = { enabled: true }
    options.stroke = { curve: 'smooth', width: 2 }
    options.tooltip = { ...options.tooltip, enabled: false }
    options.legend.show = false
  }

  return options
}

const isPlain = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v)

/** Deep merge of plain objects (arrays and other values replace), so page options keep the built theme colours. */
export function mergeChartOptions(base: BuiltChartOptions, extra: Record<string, unknown> | null | undefined): BuiltChartOptions {
  const out: BuiltChartOptions = { ...base }
  for (const [key, value] of Object.entries(extra || {})) {
    out[key] = isPlain(value) && isPlain(base?.[key]) ? mergeChartOptions(base[key], value) : value
  }
  return out
}
