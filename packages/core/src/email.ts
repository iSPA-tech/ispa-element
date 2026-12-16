/** Mail providers that people mistype. */
export const DEFAULT_EMAIL_DOMAINS: readonly string[] = ['gmail.com', 'yahoo.com', 'yahoo.com.vn', 'outlook.com', 'hotmail.com', 'icloud.com', 'live.com']

/** The most edits between a typed domain and a listed one that still counts as a typo. */
const MAX_DISTANCE = 2

/** Damerau-Levenshtein distance (a swap of two neighbouring letters is one edit), or more than `limit` when it is beyond it. */
function distance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  const rows: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 1; j <= b.length; j++) rows[0]![j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(rows[i - 1]![j]! + 1, rows[i]![j - 1]! + 1, rows[i - 1]![j - 1]! + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, rows[i - 2]![j - 2]! + 1)
      rows[i]![j] = best
    }
  }
  return rows[a.length]![b.length]!
}

/**
 * The address the person probably meant, or `null`. Only the part after the last `@` is compared, with the listed
 * domains, by Damerau-Levenshtein distance of at most two. Nothing is suggested for an address whose domain is listed,
 * for a domain that is not near any listed one, or for a value that has no part before or after the `@`. The part before
 * the `@` is returned as typed. The nearest domain wins; on a tie the first in the list.
 */
export function suggestEmailDomain(value: string, domains: readonly string[] = DEFAULT_EMAIL_DOMAINS): string | null {
  const text = value.trim()
  const at = text.lastIndexOf('@')
  if (at < 1) return null
  const local = text.slice(0, at)
  const domain = text.slice(at + 1).toLowerCase()
  if (!domain) return null
  let best: { domain: string; steps: number } | null = null
  for (const candidate of domains) {
    const known = candidate.toLowerCase()
    if (known === domain) return null
    const steps = distance(domain, known, MAX_DISTANCE)
    if (steps <= MAX_DISTANCE && (!best || steps < best.steps)) best = { domain: candidate, steps }
  }
  return best ? `${local}@${best.domain}` : null
}
