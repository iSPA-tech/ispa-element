import { watchClamp } from '@ispa-tech/element-core'
import { idOf, IspaElement, setText } from './base.ts'

/**
 * `<ispa-read-more class="ispa-read-more">` around a body that shows a few lines and its `hidden` button. The button appears when the text is
 * longer than that, and shows the rest. `less-label` is what the button says while all of it shows.
 */
export class IspaReadMore extends IspaElement {
  protected start(): (() => void) | undefined {
    const body = this.querySelector<HTMLElement>('.ispa-read-more__body')
    const button = this.querySelector<HTMLButtonElement>('.ispa-read-more__toggle')
    if (!body || !button) return
    const more = button.textContent ?? ''
    let open = false
    button.setAttribute('aria-controls', idOf(body))
    const watcher = watchClamp(body, (cut) => {
      // Open, nothing is cut, and the button is needed to take the text back.
      if (!open) button.hidden = !cut
    })
    const set = (next: boolean) => {
      open = next
      body.classList.toggle('ispa-read-more__body--collapsed', !open)
      body.classList.toggle('ispa-read-more__body--expanded', open)
      button.setAttribute('aria-expanded', String(open))
      const less = this.getAttribute('less-label')
      if (less) setText(button, open ? less : more)
      if (!open) watcher.check()
    }
    const toggle = () => set(!open)
    button.setAttribute('aria-expanded', 'false')
    button.addEventListener('click', toggle)
    return () => {
      set(false)
      watcher.stop()
      button.removeEventListener('click', toggle)
      button.hidden = true
    }
  }
}
