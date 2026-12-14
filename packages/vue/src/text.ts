type Segmenter = { segment(text: string): Iterable<unknown> }
const SegmenterCtor = (Intl as unknown as { Segmenter?: new (locale?: string, options?: { granularity: 'grapheme' }) => Segmenter }).Segmenter
const segmenter = SegmenterCtor ? new SegmenterCtor(undefined, { granularity: 'grapheme' }) : null

/**
 * The number of characters as a person counts them: an emoji with joiners, or a letter with a combining accent,
 * is one. Without `Intl.Segmenter` it falls back to code points.
 */
export function countGraphemes(text: string): number {
  if (!text) return 0
  if (!segmenter) return Array.from(text).length
  let n = 0
  for (const _ of segmenter.segment(text)) n++
  return n
}
