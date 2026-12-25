/** Colour arithmetic on `#rrggbb` and `#rrggbbaa`, for what the web does with `color-mix`. */

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number]
const pair = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')

/** `a` with `share` (0 to 1) of `b` in it. */
export const mix = (a: string, b: string, share: number): string => {
  const to = channels(b)
  return `#${channels(a).map((c, i) => pair(c + (to[i]! - c) * share)).join('')}`
}

/** The colour with an opacity of 0 to 1. */
export const fade = (hex: string, opacity: number): string => `${hex.slice(0, 7)}${pair(opacity * 255)}`

/** What the eye sees of a colour that may be translucent on an opaque one. */
export const over = (hex: string, ground: string): string => (hex.length === 9 ? mix(ground, hex, parseInt(hex.slice(7), 16) / 255) : hex)

/** The colour with its lightness moved by `step` (-1 to 1). */
export function lighten(hex: string, step: number): string {
  const [r, g, b] = channels(hex).map((c) => c / 255) as [number, number, number]
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)]
  const span = max - min
  const light = (max + min) / 2
  const saturation = span === 0 ? 0 : span / (1 - Math.abs(2 * light - 1))
  const hue = span === 0 ? 0 : max === r ? ((g - b) / span + 6) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4
  const next = Math.min(1, Math.max(0, light + step))
  const chroma = (1 - Math.abs(2 * next - 1)) * saturation
  const x = chroma * (1 - Math.abs((hue % 2) - 1))
  const rgb = [[chroma, x, 0], [x, chroma, 0], [0, chroma, x], [0, x, chroma], [x, 0, chroma], [chroma, 0, x]][Math.floor(hue) % 6]!
  return `#${rgb.map((c) => pair((c + next - chroma / 2) * 255)).join('')}`
}
