/*
 * iSPA Element numbers are `YYYY.M.N` without leading zeros, on every registry. This file says whether a number is one, and whether
 * a range written in a manifest allows it. Only the forms people write are read; anything else is "unknown", never guessed.
 */

const VERSION = /^\d{4}\.(?:[1-9]|1[0-2])\.(?:0|[1-9]\d*)$/

export const isElementVersion = (version: string) => VERSION.test(version)

/** Why `version` is refused, or null. A number with leading zeros is answered with the right form. */
export function versionProblem(version: string): string | null {
  if (VERSION.test(version)) return null
  const parts = /^v?(\d{4})\.(\d{1,2})\.(\d+)$/.exec(version)
  const right = parts && `${parts[1]}.${Number(parts[2])}.${Number(parts[3])}`
  return right && VERSION.test(right)
    ? `"${version}" is not an iSPA Element version: write ${right} (no leading zeros, no "v").`
    : `"${version}" is not an iSPA Element version: write it as YYYY.M.N, for example 2027.1.1.`
}

type Triple = [number, number, number]

export function compareVersions(a: string, b: string): number {
  const [x, y] = [a, b].map((version) => version.split('.').map((part) => parseInt(part, 10)))
  return x![0]! - y![0]! || x![1]! - y![1]! || x![2]! - y![2]!
}

const compare = (a: Triple, b: Triple) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

/** `2027`, `2027.1`, `2027.x`: the numbers that are there. Leading zeros are read as npm reads them in a range. */
function partial(text: string): number[] | null {
  if (!/^v?(\d+|[xX*])(\.(\d+|[xX*])){0,2}$/.test(text)) return null
  const parts: number[] = []
  for (const part of text.replace(/^v/, '').split('.')) {
    if (!/^\d+$/.test(part)) break
    parts.push(Number(part))
  }
  return parts
}

const floor = (p: number[]): Triple => [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0]
/** The first version after everything that `p` with `keep` numbers covers. */
const next = (p: number[], keep: number): Triple => floor([...p.slice(0, keep - 1), (p[keep - 1] ?? 0) + 1])

type Bound = (version: Triple) => boolean

function comparator(text: string): Bound | null {
  const match = /^(\^|~>|~|>=|<=|>|<|=)?(.*)$/.exec(text)!
  const operator = match[1] ?? ''
  const p = partial(match[2]!)
  if (!p) return null
  if (!p.length) return operator === '<' || operator === '>' ? () => false : () => true
  const low = floor(p)
  const within = (high: Triple): Bound => (v) => compare(v, low) >= 0 && compare(v, high) < 0
  switch (operator) {
    case '^':
      // Every iSPA number starts with a year, so a caret always ends with the year.
      return within(next(p, p[0] ? 1 : Math.min(p.length, p[1] ? 2 : 3)))
    case '~':
    case '~>':
      return within(next(p, Math.min(p.length, 2)))
    case '>=':
      return (v) => compare(v, low) >= 0
    case '<':
      return (v) => compare(v, low) < 0
    case '>':
      return p.length === 3 ? (v) => compare(v, low) > 0 : (v) => compare(v, next(p, p.length)) >= 0
    case '<=':
      return p.length === 3 ? (v) => compare(v, low) <= 0 : (v) => compare(v, next(p, p.length)) < 0
    default:
      return p.length === 3 ? (v) => compare(v, low) === 0 : within(next(p, p.length))
  }
}

/** The range as a test, or null when the text is no range of numbers. */
export function parseRange(range: string): ((version: string) => boolean) | null {
  const sets: Bound[][] = []
  for (const alternative of range.split('||')) {
    const hyphen = /^\s*(\S+)\s+-\s+(\S+)\s*$/.exec(alternative)
    const words = hyphen
      ? [`>=${hyphen[1]}`, `<=${hyphen[2]}`]
      : alternative.trim().replace(/(\^|~>|~|>=|<=|>|<|=)\s+/g, '$1').split(/\s+/)
    const bounds = words.map((word) => comparator(word || '*'))
    if (bounds.some((bound) => !bound)) return null
    sets.push(bounds as Bound[])
  }
  return (version) => {
    const triple = version.split('.').map(Number) as Triple
    return sets.some((set) => set.every((bound) => bound(triple)))
  }
}

/** true or false, or null when the range or the version cannot be read. A prerelease is not an iSPA number: unknown. */
export function satisfies(version: string, range: string): boolean | null {
  const test = parseRange(range)
  return test && /^\d+\.\d+\.\d+$/.test(version) ? test(version) : null
}
