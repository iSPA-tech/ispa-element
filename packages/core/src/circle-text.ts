export type CircleSpeed = 'none' | 'slow' | 'normal'

export const CIRCLE_SPEEDS: readonly CircleSpeed[] = ['none', 'slow', 'normal']

/** A known speed name, or `slow` for anything else. */
export function circleSpeed(value: unknown): CircleSpeed {
  return CIRCLE_SPEEDS.includes(value as CircleSpeed) ? (value as CircleSpeed) : 'slow'
}

/** The circle of the `circle` effect of `text-effect`, in a 100 by 100 box: radius 38 around the middle, drawn from the left edge. */
export const CIRCLE_PATH = 'M12 50 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0'

const RADIUS = 38
const MAX_FONT = 11
// An average letter is 0.7 of its size wide at the widest (capitals), so a ring of n letters needs n * size * 0.7 of the circle.
const LETTER = 0.7

/**
 * What to write on the ring for `text`: the text with a dot after it, repeated as often as the ring has room for at
 * the largest size (11), or once at a smaller size when the text is long. `circumference` is the length the text is
 * stretched to (`textLength`). The visible ring is decorative; the text itself goes once in a visually hidden element.
 */
export function circleLayout(text: string): { ring: string; copies: number; fontSize: number; circumference: number } {
  const circumference = Math.round(2 * Math.PI * RADIUS * 100) / 100
  const clean = text.trim().replace(/\s+/g, ' ')
  if (!clean) return { ring: '', copies: 0, fontSize: MAX_FONT, circumference }
  const unit = `${clean} • `
  const length = Array.from(unit).length
  const copies = Math.max(1, Math.floor(circumference / (length * MAX_FONT * LETTER)))
  const fontSize = Math.floor(Math.min(MAX_FONT, circumference / (copies * length * LETTER)) * 10) / 10
  return { ring: unit.repeat(copies), copies, fontSize, circumference }
}
