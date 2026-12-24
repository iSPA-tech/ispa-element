/** The class a tag extends. On a server there is no `HTMLElement`: the file can still be imported there, and registers nothing. */
export const Base = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement

/**
 * A tag that adds something to the markup inside it. `start` runs when that markup is there, and what it returns takes everything back:
 * a tag that leaves the page, or that a framework moves, is then as the page wrote it.
 */
export abstract class IspaElement extends Base {
  #stop: (() => void) | null = null
  #waiting = false

  protected abstract start(): (() => void) | undefined

  connectedCallback(): void {
    // A script in the head without `defer` runs before the parser has reached the content.
    if (document.readyState === 'loading' && !this.nextSibling) {
      if (this.#waiting) return
      this.#waiting = true
      document.addEventListener('DOMContentLoaded', () => this.isConnected && this.#start(), { once: true })
    } else this.#start()
  }

  disconnectedCallback(): void {
    this.#stop?.()
    this.#stop = null
  }

  /** Read the markup again, after the page changed it or set a value by a script. */
  refresh(): void {
    if (!this.isConnected) return
    this.disconnectedCallback()
    this.#start()
  }

  #start(): void {
    this.#stop ??= this.start() ?? null
  }
}

/** The first element of a piece of markup. */
export function draw<T extends Element = HTMLElement>(markup: string): T {
  const template = document.createElement('template')
  template.innerHTML = markup
  return template.content.firstElementChild as T
}

export const escapeText = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')

/** What a person's own input on a native control would send. */
export function announce(control: Element): void {
  control.dispatchEvent(new Event('input', { bubbles: true }))
  control.dispatchEvent(new Event('change', { bubbles: true }))
}

let ids = 0
/** The id of an element; one is made up when it has none. */
export const idOf = (el: Element): string => (el.id ||= `ispa-${++ids}`)
