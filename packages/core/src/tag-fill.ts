import { cssColor } from './safe.ts'

/** `#rgb`, `#rrggbb` or an opaque `rgb(r, g, b)` as three 0..255 channels, or null when the value is something else. */
function channels(value: string): [number, number, number] | null {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1]
  if (hex) {
    const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number]
  }
  const rgb = value.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,/]\s*(?:1(?:\.0*)?|100%)\s*)?\)$/i)
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null
}

/** WCAG relative luminance. */
function luminance([r, g, b]: [number, number, number]): number {
  const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * x + 0.7152 * y + 0.0722 * z
}

/** A custom colour fills the tag. The text is black or white, whichever has more contrast: one of them always reaches 4.5:1. */
export function tagFill(value: unknown): { backgroundColor: string; borderColor: string; color: string } | null {
  const color = cssColor(value)
  const rgb = color ? channels(color) : null
  if (!color || !rgb) return null
  const l = luminance(rgb)
  return { backgroundColor: color, borderColor: color, color: 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? '#ffffff' : '#000000' }
}
