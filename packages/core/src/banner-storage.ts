const PREFIX = 'ispa-banner:'
const DAY = 24 * 60 * 60 * 1000

/** True while the visitor's dismissal of `key` is still in force. Blocked or damaged storage counts as not dismissed. */
export function isDismissed(key: string, now: number = Date.now()): boolean {
  try {
    const until = Number(localStorage.getItem(PREFIX + key))
    return Number.isFinite(until) && until > now
  } catch {
    return false
  }
}

/** Remember the dismissal of `key` for `days` days; 0 means 365 days. Storage that refuses is ignored. */
export function dismiss(key: string, days: number, now: number = Date.now()): void {
  try {
    localStorage.setItem(PREFIX + key, String(now + (days > 0 ? days : 365) * DAY))
  } catch {
    // Blocked or full: the banner will show again next time.
  }
}

/** Forget the dismissal of `key`. */
export function reset(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    // Nothing to clear.
  }
}
