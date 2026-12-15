/** A position in 0..100: out of range is clamped, anything that is not a number (or a numeric string) gives `fallback`. */
export function clampPercent(value: unknown, fallback = 50): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN
  if (!Number.isFinite(n)) return fallback
  return Math.min(100, Math.max(0, n))
}
