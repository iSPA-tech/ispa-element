/** @internal Not part of the public API: it is here for the adapters, and may change or go without a release note. What is known of a list whose options come from a server, at one moment. */
export type ServerSearch = {
  /** The text that the options answer, when the page tells it. */
  optionsFor?: string | null
  /** The text in the field. */
  typed: string
  /** The last text that the page was asked for. Not the typed one when the field emptied itself, after a choice or as the list closed. */
  asked: string
  loading?: boolean
  /** The values that were listed when the page was asked, and those of now. */
  before?: readonly unknown[] | null
  now?: readonly unknown[]
}

/** @internal Not part of the public API, as above. Whether two lists hold the same values in the same order. */
export const sameValues = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((value, index) => value === b[index])

/** A space at an end, and how a letter with a mark is stored, make no other text: a server may trim and compose what it gives back. */
const asText = (text: string) => text.trim().normalize('NFC')

/**
 * @internal Not part of the public API, as above.
 * Whether the options are the answer to an older text, and so no results of the text in the field: they must not be chosen. A page tells for sure with
 * `optionsFor`. Without it, the options are old while the page loads and lists what it did before the text was typed. A page that gives neither is not
 * known to be waiting.
 */
export function isOldAnswer({ optionsFor, typed, asked, loading, before, now = [] }: ServerSearch): boolean {
  if (optionsFor !== undefined && optionsFor !== null) {
    const answered = asText(optionsFor)
    return answered !== asText(typed) && answered !== asText(asked)
  }
  return loading === true && !!before && sameValues(before, now)
}
