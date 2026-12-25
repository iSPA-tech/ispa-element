export type CountdownUnit = 'days' | 'hours' | 'minutes' | 'seconds'
export type CountdownResult = { done: boolean; parts: Partial<Record<CountdownUnit, number>> }

const ORDER: CountdownUnit[] = ['days', 'hours', 'minutes', 'seconds']
const SECONDS: Record<CountdownUnit, number> = { days: 86_400, hours: 3_600, minutes: 60, seconds: 1 }

/**
 * The time from `now` to `target` (both epoch ms) split into the listed units. The largest listed unit takes the
 * remainder, so `['hours', 'minutes']` gives 51 hours for 2 days and 3 hours. A target that is now, in the past or
 * not a finite number is `done` with every part 0, so the parts are never negative and never NaN.
 */
export function countdownParts(target: number, now: number, units: CountdownUnit[]): CountdownResult {
  const listed = ORDER.filter((u) => units.includes(u))
  const parts: Partial<Record<CountdownUnit, number>> = {}
  if (!Number.isFinite(target) || !Number.isFinite(now) || target <= now) {
    for (const u of listed) parts[u] = 0
    return { done: true, parts }
  }
  let left = Math.floor((target - now) / 1000)
  for (const u of listed) {
    parts[u] = Math.floor(left / SECONDS[u])
    left -= parts[u]! * SECONDS[u]
  }
  return { done: false, parts }
}

/**
 * Call `onTick` now and then each time the visible seconds change, until the target is reached. Every tick is
 * computed from `Date.now()`, never by subtracting a second, so a tab that slept for hours shows the right time at
 * the next tick, and a `visibilitychange` to visible ticks at once. Returns a cleanup that stops it.
 */
export function startCountdown(target: number, onTick: (result: CountdownResult) => void, units: CountdownUnit[]): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false
  const stop = () => {
    stopped = true
    if (timer !== undefined) clearTimeout(timer)
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible)
  }
  const tick = () => {
    if (stopped) return
    if (timer !== undefined) clearTimeout(timer)
    const now = Date.now()
    const result = countdownParts(target, now, units)
    onTick(result)
    if (result.done) return stop()
    // The next change is when the remaining time drops below the next whole second.
    timer = setTimeout(tick, Math.ceil((target - now) % 1000) || 1000)
  }
  function onVisible() {
    if (document.visibilityState !== 'hidden') tick()
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible)
  tick()
  return stop
}

/**
 * The target as epoch ms, from an ISO 8601 string, epoch ms or a Date. Anything else (an empty string, text,
 * null, an invalid Date) gives NaN, which `countdownParts` reads as an ended countdown.
 */
export function countdownTarget(to: string | number | Date): number {
  if (typeof to === 'number') return to
  if (to instanceof Date) return to.getTime()
  if (typeof to === 'string' && to.trim() !== '') return /^\s*\d+\s*$/.test(to) ? Number(to) : Date.parse(to)
  return Number.NaN
}

const UNIT_NAME: Record<CountdownUnit, Intl.NumberFormatOptions['unit']> = { days: 'day', hours: 'hour', minutes: 'minute', seconds: 'second' }

/**
 * The parts in words for a screen reader ("2 days, 3 hours"): the non-zero parts, or the smallest listed unit
 * when all are 0. Seconds are left out when a larger unit is listed, because the text is read once a minute.
 */
export function countdownWords(parts: Partial<Record<CountdownUnit, number>>, locale?: string): string {
  let listed = ORDER.filter((u) => u in parts)
  if (listed.length > 1) listed = listed.filter((u) => u !== 'seconds')
  const shown = listed.filter((u) => (parts[u] ?? 0) > 0)
  const use = shown.length ? shown : listed.slice(-1)
  const words = use.map((u) =>
    new Intl.NumberFormat(locale || undefined, { style: 'unit', unit: UNIT_NAME[u], unitDisplay: 'long' }).format(parts[u] ?? 0),
  )
  // Hermes, the engine of React Native, has no `Intl.ListFormat`.
  return Intl.ListFormat ? new Intl.ListFormat(locale || undefined, { type: 'unit', style: 'long' }).format(words) : words.join(', ')
}
