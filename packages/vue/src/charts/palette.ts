export type ChartStatus = 'success' | 'warning' | 'danger' | 'info'

export type ChartPalette = {
  /** Chart slots 1 to 5, in order. */
  categorical: string[]
  /** Colour for a grouped remainder ("other"). */
  other: string
  status: Record<ChartStatus, string>
  /** Surface colour, used for the gap between bars and donut parts. */
  surface: string
  grid: string
  axis: string
  /** Text drawn inside the chart (donut centre value). */
  ink: string
}

/**
 * Read the chart colours from the CSS custom properties of `root` (the document root by default).
 * Call it again after a theme switch: the values are resolved at call time.
 */
export function readPalette(root: Element = document.documentElement): ChartPalette {
  const style = getComputedStyle(root)
  const read = (name: string) => String(style.getPropertyValue(name) || '').trim()
  return {
    categorical: [1, 2, 3, 4, 5].map((n) => read(`--color-chart-${n}`)),
    other: read('--color-chart-other'),
    status: {
      // The `-mark` tokens are the fills without text on them; they stay readable on a dark card.
      success: read('--color-success-mark') || read('--color-success'),
      warning: read('--color-warning-mark') || read('--color-warning'),
      danger: read('--color-danger-mark') || read('--color-danger'),
      info: read('--color-info-mark') || read('--color-info'),
    },
    surface: read('--color-surface'),
    grid: read('--color-chart-grid'),
    axis: read('--color-chart-axis'),
    ink: read('--color-ink'),
  }
}
