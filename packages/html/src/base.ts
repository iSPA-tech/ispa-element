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

  /** A tag that names `observedAttributes` starts again when the page changes one of them. */
  attributeChangedCallback(_name: string, from: string | null, to: string | null): void {
    if (this.#stop && from !== to) this.refresh()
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

/** Put what a tag draws in the place of what the page wrote in it. Returns the way back. */
export function fill(el: Element, ...drawn: Node[]): () => void {
  const own = [...el.childNodes]
  el.replaceChildren(...drawn)
  return () => el.replaceChildren(...own)
}

/** Change a text where it stands: a framework that wrote it goes on writing in the same place. */
export function setText(el: Element, text: string): void {
  const own = el.firstChild
  if (own instanceof Text && !own.nextSibling) own.data = text
  else el.textContent = text
}

export const escapeText = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')

/** What a person's own input on a native control would send. */
export function announce(control: Element): void {
  control.dispatchEvent(new Event('input', { bubbles: true }))
  control.dispatchEvent(new Event('change', { bubbles: true }))
}

/**
 * Ask the page: an event that it can prevent, or answer later with `event.detail.wait(promise)`. Gives `false` when it was prevented,
 * else what the promise gives, or nothing when the page did not wait.
 */
export function ask(el: Element, name: string, detail: object = {}): false | Promise<unknown> | undefined {
  let answer: Promise<unknown> | undefined
  const event = new CustomEvent(name, { bubbles: true, cancelable: true, detail: { ...detail, wait: (promise: Promise<unknown>) => void (answer = promise) } })
  return el.dispatchEvent(event) ? answer : false
}

let ids = 0
/** The id of an element; one is made up when it has none. */
export const idOf = (el: Element): string => (el.id ||= `ispa-${++ids}`)

/** The attributes of a native control that the field drawn over it takes over. */
export const MIRRORED = ['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-invalid', 'aria-required', 'disabled', 'readonly']

/** Give the drawn field the name, the state and the description of its native control; `also` describes it further. */
export function mirror(native: HTMLInputElement | HTMLSelectElement, input: HTMLInputElement, also?: Element): void {
  for (const name of MIRRORED.slice(0, 5)) {
    const value = name === 'aria-required' && native.required ? 'true' : native.getAttribute(name)
    if (value !== null) input.setAttribute(name, value)
    else input.removeAttribute(name)
  }
  if (also) input.setAttribute('aria-describedby', [native.getAttribute('aria-describedby'), idOf(also)].filter(Boolean).join(' '))
  // A label for the native control names the drawn field too.
  if (!native.hasAttribute('aria-label') && !native.hasAttribute('aria-labelledby') && native.labels?.length) input.setAttribute('aria-labelledby', Array.from(native.labels, idOf).join(' '))
  input.disabled = native.disabled
}

/**
 * Hide a native control under the one that is drawn. It stays for the form, for the browser's checks and for its label: the focus it gets
 * goes on to `input`. Returns the way back.
 */
export function coverNative(native: HTMLElement, input: HTMLInputElement): () => void {
  const tabIndex = native.getAttribute('tabindex')
  if (tabIndex) input.tabIndex = Number(tabIndex)
  native.tabIndex = -1
  native.setAttribute('data-drawn', '')
  native.setAttribute('aria-hidden', 'true')
  const pass = () => input.focus()
  native.addEventListener('focus', pass)
  return () => {
    native.removeEventListener('focus', pass)
    native.removeAttribute('data-drawn')
    native.removeAttribute('aria-hidden')
    if (tabIndex === null) native.removeAttribute('tabindex')
    else native.setAttribute('tabindex', tabIndex)
  }
}

const read = new Map<string, Record<string, string>>()
/**
 * A text in the language of the page. `data-ispa-texts` on the element, or on one around it such as `<html>`, holds a JSON object with the
 * keys of the Vue and React packages: `{"ispa.datepicker.today": "Hôm nay"}`.
 */
export function textOf(el: Element, key: string, fallback: string): string {
  for (let at = el.closest('[data-ispa-texts]'); at; at = at.parentElement?.closest('[data-ispa-texts]') ?? null) {
    const json = at.getAttribute('data-ispa-texts')!
    if (!read.has(json)) read.set(json, JSON.parse(json))
    const text = read.get(json)![key]
    if (text) return text
  }
  return fallback
}
