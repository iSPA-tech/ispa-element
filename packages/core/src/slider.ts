/** Slider arithmetic without any DOM: snapping to a step, and the value a pointer position or a key stands for. */

/** Digits after the point, also for a number the engine writes with an exponent (`1e-7`). */
const decimals = (n: number) => {
  const [digits = '', exponent = '0'] = String(n).split('e')
  return Math.min(100, Math.max(0, (digits.split('.')[1]?.length ?? 0) - Number(exponent)))
}

/** `value` clamped to `min`..`max` and rounded to the nearest step counted from `min` (the maximum is always allowed). */
export function snapToStep(value: number, min: number, max: number, step: number): number {
  if (!Number.isFinite(value)) return min
  const clamped = Math.min(max, Math.max(min, value))
  if (!(step > 0)) return clamped
  const places = Math.max(decimals(step), decimals(min))
  const snapped = Math.min(max, Number((min + Math.round((clamped - min) / step) * step).toFixed(places)))
  // The maximum is a value even when the step does not land on it: a value nearer to it snaps to it.
  return Math.abs(clamped - max) < Math.abs(clamped - snapped) ? max : snapped
}

/** Where `value` sits between `min` and `max`, from 0 to 1. */
export const ratioOf = (value: number, min: number, max: number): number => (max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0)

/** The value at a position `ratio` (0 to 1) along the rail. */
export const valueAtRatio = (ratio: number, min: number, max: number, step: number): number => snapToStep(min + Math.min(1, Math.max(0, ratio)) * (max - min), min, max, step)

/**
 * The value a key moves to, or null for any other key. Arrows move one step, PageUp and PageDown a tenth of the range
 * (never less than a step), Home and End go to the ends. From a value between two steps (a maximum the step does not land on)
 * an arrow goes to the nearest step on its side.
 */
export function sliderKey(key: string, value: number, min: number, max: number, step: number): number | null {
  const big = Math.max(step, (max - min) / 10)
  // The position in steps; the small number absorbs floating point noise on a value that is on a step.
  const at = step > 0 ? (value - min) / step : 0
  const above = min + (Math.floor(at + 1e-6) + 1) * step
  const below = min + (Math.ceil(at - 1e-6) - 1) * step
  switch (key) {
    case 'ArrowRight':
    case 'ArrowUp': return snapToStep(above, min, max, step)
    case 'ArrowLeft':
    case 'ArrowDown': return snapToStep(below, min, max, step)
    case 'PageUp': return snapToStep(value + big, min, max, step)
    case 'PageDown': return snapToStep(value - big, min, max, step)
    case 'Home': return min
    case 'End': return max
    default: return null
  }
}
