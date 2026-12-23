---
id: chart
status: beta
summary: Themed ApexCharts chart for dashboards (trend, bars, donut and spark) that takes its colours from the chart tokens.
anatomy: [root, canvas]
api:
  props:
    type: { type: string, default: trend, values: [trend, bars, donut, spark] }
    series: { type: array }
    categories: { type: array, default: [] }
    palette: { type: string, default: categorical, values: [categorical, status] }
    statusKeys: { type: array, default: [] }
    height: { type: number, default: null }
    options: { type: object, default: {} }
    horizontal: { type: boolean, default: false }
    firstSlot: { type: number, default: 1, values: [1, 2, 3, 4, 5] }
  slots: []
  events: []
states: [idle, hover]
keyboard:
  - { keys: [Tab], action: 'focus the chart, then each legend entry' }
  - { keys: [ArrowLeft, ArrowRight], action: move between data points }
  - { keys: [Enter, Space], action: toggle the focused legend entry }
aria:
  role: application
  attributes: [aria-label, aria-hidden, aria-pressed]
motion:
  - part: canvas
    property: [path, transform]
    duration: 200ms
    curve: ApexCharts default easing
    reduced: drawn in its final state, no animation
footprint: { width: fluid, min_width: '0', height: '260px trend and bars, 280px donut, 32px spark' }
strings: {}
depends_on: []
gate: [light, dark, 375px, keyboard, reduced-motion, axe, no-console-errors]
---

# Chart

Needs the `apexcharts` package (an optional peer). It is loaded on first use, so an application that never
shows a chart never downloads it.

## Types

- `trend`: smooth area for a value over time. A legend shows from two series.
- `bars`: columns; `horizontal` turns them so long category names stay readable.
- `donut`: parts of a whole. `series` is a flat number array; put the part names in `options.labels`.
- `spark`: a 32px line with no axes, tooltip or legend.

## Colours

Colours come from CSS custom properties on the document root: `--color-chart-1` to `--color-chart-5`,
`--color-chart-grid`, `--color-chart-axis`, `--color-surface`, `--color-ink`, and the status colours.

- `palette="categorical"` (default): series take the chart slots in order. `firstSlot` rotates the order, so a
  one-series chart can use another slot.
- `palette="status"`: only for series that really are statuses. `statusKeys` gives one of `success`, `warning`,
  `danger`, `info` per series.

The chart reads the colours again when the root's `class` or `data-theme` attribute changes, so a theme switch
recolours it in place.

## Options

`options` is merged over the built options: plain objects merge deeply, arrays and other values replace. Numbers
on the value axis and in tooltips are formatted with the locale from the plugin (`locale()`).

The value axis starts at 0. For values below zero set `options.yaxis.min` (a number, or a function that gets the lowest
value), or they are cut off.

## Updates

A change of `series` updates the chart in place. A change of options keeps the chart when its ApexCharts type is
the same, and rebuilds it otherwise.

## Accessibility

ApexCharts supplies the accessibility of `trend`, `bars` and `donut`: the drawing is focusable, has a generated
label ("area chart with 2 data series: …"), supports arrow-key navigation between points, and its legend entries
are buttons. So:

- Do not put `role` or `aria-label` on the component: the root would then hide those controls.
- For a better description, pass `options.chart.accessibility.description`.
- State the data in text as well (a figure, a table or a summary); a donut has no legend.

A `spark` is decorative: it repeats a figure the page already states. It is `aria-hidden`, and ApexCharts adds
no role, label or tab stop to it.

## Reduced motion

The chart is drawn without its entry and update animations.
