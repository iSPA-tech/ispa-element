/**
 * Colour helpers for `color-input`: read a hex colour in the forms people type, and the WCAG 2.x contrast ratio of two colours.
 * Framework-free. The Blade package has a PHP port (`IspaTech\Element\Blade\Color`); both read the cases in
 * `packages/contracts/fixtures/color-input.json`.
 */

/** `#abc`, `abc`, `#AABBCC` and ` #AbCdEf ` give `#aabbcc` style text (lower case, six digits); anything else gives null. */
export function parseHex(input: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(input ?? '').trim())
  if (!m) return null
  const digits = m[1]!.length === 3 ? [...m[1]!].map((c) => c + c).join('') : m[1]!
  return `#${digits.toLowerCase()}`
}

/** WCAG relative luminance of a `#rrggbb` colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The contrast ratio of two colours (1 to 21), rounded down to 2 decimals, so a ratio just under a WCAG threshold never reads as passing. A colour that is not a hex colour gives 0. */
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [parseHex(a), parseHex(b)]
  if (x === null || y === null) return 0
  const [la, lb] = [luminance(x), luminance(y)]
  const ratio = (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
  return Math.floor(ratio * 100) / 100
}

/** WCAG AA: 4.5 for normal text, 3 for large text. */
export function passesAA(ratio: number, large = false): boolean {
  return ratio >= (large ? 3 : 4.5)
}
