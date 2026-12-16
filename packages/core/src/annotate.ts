export type AnnotateMark = 'underline' | 'circle' | 'box' | 'highlight'

export const ANNOTATE_MARKS: readonly AnnotateMark[] = ['underline', 'circle', 'box', 'highlight']

/**
 * The four hand-drawn shapes of the `annotate` effect of `text-effect`, as SVG path data in a 100 by 24 box that the
 * SVG stretches over the text (`preserveAspectRatio="none"`). `underline`, `circle` and `box` are strokes;
 * `highlight` is a closed band meant to be filled.
 */
export const ANNOTATE_PATHS: Record<AnnotateMark, string> = {
  underline: 'M2 17 C 20 13, 38 20, 58 16 S 88 18, 98 14',
  circle: 'M52 3 C 80 1, 98 7, 96 13 C 94 20, 62 23, 40 22 C 14 21, 2 15, 5 9 C 9 3, 36 2, 68 4',
  box: 'M4 5 L96 3 L97 20 L3 21 L5 4',
  highlight: 'M0 7 L100 3 L99 20 L1 22 Z',
}

/** A known mark name, or `underline` for anything else. */
export function annotateMark(value: unknown): AnnotateMark {
  return ANNOTATE_MARKS.includes(value as AnnotateMark) ? (value as AnnotateMark) : 'underline'
}
