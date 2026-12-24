import { bemClasses, CLOSE_ICON, copyButtonRecipe, copyText, recipeValue } from '@ispa-tech/element-core'
import { Base } from './base.ts'

type State = 'idle' | 'copied' | 'failed'

const COPY =
  '<path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z"/>' +
  '<path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.44A1.5 1.5 0 008.378 6H4.5z"/>'
const CHECK =
  '<path fill-rule="evenodd" clip-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"/>'
const CROSS = `<path fill-rule="evenodd" clip-rule="evenodd" d="${CLOSE_ICON}"/>`

/**
 * `<ispa-copy-button value="…" label="Copy key">` draws a button that copies the value, or the text of the element that the selector in
 * `target` finds, and says so for a moment. Attributes: `variant` (`default`, `primary`, `ghost`, `text`, `link`), `size`, `icon-only`
 * (the label is then read out but not shown), `disabled`, `timeout` (2000), and the texts `label`, `copied-label`, `failed-label`.
 * Events: `ispa:copy` with the text in `detail`, and `ispa:copy-failed`.
 */
export class IspaCopyButton extends Base {
  static observedAttributes = ['variant', 'size', 'label', 'copied-label', 'failed-label', 'icon-only', 'disabled']
  #state: State = 'idle'
  #timer: ReturnType<typeof setTimeout> | undefined
  #button: HTMLButtonElement | null = null

  connectedCallback(): void {
    if (!this.#button) {
      this.innerHTML = `<button type="button"><span aria-hidden="true">${[COPY, CHECK, CROSS].map((path) => `<svg viewBox="0 0 20 20" fill="currentColor">${path}</svg>`).join('')}</span> </button><span role="status" aria-live="polite"></span>`
      this.#button = this.querySelector('button')
      this.#button!.addEventListener('click', () => void this.#run())
    }
    this.#draw()
  }

  disconnectedCallback(): void {
    clearTimeout(this.#timer)
    this.#state = 'idle'
  }

  attributeChangedCallback(): void {
    if (this.#button) this.#draw()
  }

  #label(state: State): string {
    if (state === 'copied') return this.getAttribute('copied-label') || 'Copied'
    if (state === 'failed') return this.getAttribute('failed-label') || 'Copy failed, select the text'
    return this.getAttribute('label') || 'Copy'
  }

  #draw(): void {
    const button = this.#button!
    const disabled = this.hasAttribute('disabled')
    const asked = this.getAttribute('variant')
    // `-off` values are for a disabled button, not for the page to ask for.
    const look = recipeValue(copyButtonRecipe, 'look', asked?.endsWith('-off') ? undefined : asked)
    const { root, parts } = bemClasses(copyButtonRecipe, { look: disabled ? `${look}-off` : look, size: this.getAttribute('size'), state: this.#state })
    // The classes of the page stay.
    this.classList.remove(...[...this.classList].filter((name) => name.startsWith(copyButtonRecipe.block)))
    this.classList.add(...root.split(' '))
    this.dataset.state = this.#state
    const icon = button.firstElementChild!
    const iconOnly = this.hasAttribute('icon-only')
    button.className = parts.button!
    button.disabled = disabled
    icon.className = parts.icon!
    ;['copy-icon', 'check-icon', 'cross-icon'].forEach((part, i) => icon.children[i]!.setAttribute('class', parts[part]!))
    // Without an element of its own, so that a host theme has nothing to style.
    button.lastChild!.textContent = iconOnly ? '' : this.#label(this.#state)
    if (iconOnly) button.setAttribute('aria-label', this.#label('idle'))
    else button.removeAttribute('aria-label')
    const live = this.lastElementChild as HTMLElement
    live.className = parts.live!
    live.textContent = this.#state === 'idle' ? '' : this.#label(this.#state)
  }

  #set(state: State): void {
    this.#state = state
    this.#draw()
  }

  async #run(): Promise<void> {
    const target = this.getAttribute('target')
    const source = target ? document.querySelector(target) : null
    const text = this.getAttribute('value') || (source?.textContent ?? '')
    const ok = await copyText(text)
    clearTimeout(this.#timer)
    this.#set(ok ? 'copied' : 'failed')
    // The person can still copy by hand.
    if (!ok && source) window.getSelection()?.selectAllChildren(source)
    this.dispatchEvent(ok ? new CustomEvent('ispa:copy', { bubbles: true, detail: text }) : new CustomEvent('ispa:copy-failed', { bubbles: true }))
    this.#timer = setTimeout(() => this.#set('idle'), Number(this.getAttribute('timeout') ?? 2000))
  }
}
