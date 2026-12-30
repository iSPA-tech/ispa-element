// What the text controls of the web adapters share about input methods: Vietnamese Telex, Chinese pinyin, Japanese kana. While such a method composes,
// the text in the field is not finished, and Enter and Escape are for the method.

/**
 * @internal Not part of the public API: it is here for the adapters, and may change or go without a release note.
 * Whether a key belongs to an input method. Safari ends the composition before the `keydown` of the key that ended it: there only the key code 229 tells.
 */
export const isImeKey = (event: { isComposing?: boolean; keyCode?: number }): boolean => event.isComposing === true || event.keyCode === 229

/** @internal Not part of the public API, as above. */
export type Composition = {
  /** For `compositionstart`. */
  start(): void
  /** For `compositionend`, and for the end of anything that ends without one, such as the focus. True when something was composed. */
  end(): boolean
  /** Whether the text of this `input` event is not finished. */
  holds(event: Event): boolean
  /**
   * The unfinished text has changed: `tell` runs when it stays as it is for a moment. The next call takes the place of this one, and an end of any kind
   * drops it. Many keyboards of a phone compose every word, so a search that waited for the end would show nothing to a person who stops and looks.
   */
  paused(tell: () => void): void
  /** Drops what `paused` waits with: the text went back, was taken or is gone. */
  forget(): void
  /** Something is being composed. */
  readonly on: boolean
}

/** Longer than between two keys of a word, short enough to be an answer. */
const PAUSE = 400

/** @internal Not part of the public API, as above. Tells unfinished text from finished text, for one field. */
export function createComposition(): Composition {
  let on = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const forget = () => clearTimeout(timer)
  return {
    start: () => void (on = true),
    end() {
      const was = on
      on = false
      forget()
      return was
    },
    holds(event) {
      const { isComposing, inputType = '' } = event as InputEvent
      if (isComposing) on = true
      // An ordinary key was typed: a field that was hidden or changed its type can lose the end of a composition, and must not stay deaf. The text that
      // a composition puts in may come with a no as well, just before the end. An event that a page makes itself says nothing.
      else if (isComposing === false && !inputType.includes('Composition')) {
        on = false
        forget()
      }
      return on
    },
    paused(tell) {
      forget()
      timer = setTimeout(tell, PAUSE)
    },
    forget,
    get on() {
      return on
    },
  }
}

/**
 * @internal Not part of the public API, as above.
 * A text to compare without case: "Đặng" can be written as one character for each letter (NFC) or with its marks apart (NFD), as file names of macOS are.
 */
export const plainText = (text: unknown): string => sameForm(text).toLowerCase()
const sameForm = (text: unknown) => String(text ?? '').normalize('NFC')
/** @internal Not part of the public API, as above. Whether two texts read the same, in whichever form they are written. */
export const readsSame = (a: unknown, b: unknown): boolean => sameForm(a) === sameForm(b)
