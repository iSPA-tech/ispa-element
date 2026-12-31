export type TextFieldOptions = {
  /** The most characters, shown behind the count. */
  limit?: number | string | null
  /** Clearing a search field also asks for the search without a text. */
  search?: boolean
}

/**
 * `x-data="ispaTextField({ limit, search })"` on the root of a Blade input or textarea with live parts: the text for the count and the clear
 * button, and the password toggle that keeps the caret. `read()` takes the text that is in the field, because a browser that opens the page
 * again puts it back and sends no event; the markup does not repeat it, so a password is not written into another attribute.
 */
export function ispaTextField({ limit = null, search = false }: TextFieldOptions = {}) {
  return {
    text: '',
    visible: false,
    init(this: { $nextTick: (then: () => void) => void; read: () => void }) {
      this.read()
      this.$nextTick(() => this.read())
    },
    read(this: { $root: HTMLElement; text: string }) {
      this.text = this.$root.querySelector<HTMLInputElement>('[x-ref=input], textarea')?.value ?? ''
    },
    /** After the browser has put the first values back: a `reset` event comes before that. */
    readLater(this: { read: () => void }) {
      setTimeout(() => this.read())
    },
    count(this: { text: string }): string {
      const length = typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(this.text)].length : [...this.text].length
      return limit === null ? String(length) : `${length} / ${limit}`
    },
    toggle(this: { visible: boolean; $nextTick: (then: () => void) => void }, input: HTMLInputElement, button: HTMLElement) {
      const [from, to] = [input.selectionStart, input.selectionEnd]
      this.visible = !this.visible
      if (document.activeElement === button) return
      this.$nextTick(() => {
        input.focus()
        if (from !== null && to !== null) input.setSelectionRange(from, to)
      })
    },
    send(input: HTMLInputElement, text: string) {
      input.dispatchEvent(new CustomEvent('search', { detail: text, bubbles: true }))
    },
    clear(this: { send: (input: HTMLInputElement, text: string) => void }, input: HTMLInputElement) {
      input.value = ''
      input.dispatchEvent(new Event('input', { bubbles: true }))
      if (search) this.send(input, '')
      input.focus()
    },
  }
}
