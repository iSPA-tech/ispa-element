export type RGBA = { r: number; g: number; b: number; a: number }

/** Parse #rgb, #rrggbb or `rgb(r g b / a)` (space or comma separated). */
export function parseColor(value: string): RGBA {
  const v = value.trim().toLowerCase()
  if (v.startsWith('#')) {
    const h = v.length === 4 ? [...v.slice(1)].map((c) => c + c).join('') : v.slice(1)
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 }
  }
  const m = v.match(/^rgba?\(([^)]+)\)$/)
  if (!m) throw new Error(`Unsupported color: ${value}`)
  const parts = m[1]!.split(/[\s,/]+/).filter(Boolean).map(Number)
  return { r: parts[0]!, g: parts[1]!, b: parts[2]!, a: parts[3] ?? 1 }
}

/** Composite a (possibly translucent) color over an opaque backdrop. */
export function composite(fg: RGBA, bg: RGBA): RGBA {
  const a = fg.a
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 }
}

function luminance({ r, g, b }: RGBA): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/**
 * WCAG 2.x contrast ratio. A translucent background is composited over `parent` (default white) first,
 * then a translucent foreground is composited over that background.
 */
export function contrast(fg: string, bg: string, parent = '#ffffff'): number {
  const base = composite(parseColor(bg), parseColor(parent))
  const top = composite(parseColor(fg), base)
  const [hi, lo] = [luminance(top), luminance(base)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}
