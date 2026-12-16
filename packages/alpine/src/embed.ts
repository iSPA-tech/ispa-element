/**
 * `x-data="ispaEmbed()"` on the root of an `<x-ispa::embed>` that has a facade: a `[data-part="box"]` holding the
 * `[data-part="facade"]` link. The root carries what the frame needs as `data-frame-src`, `data-title`, `data-allow`
 * and `data-frame-class`, written by the server. A press on the facade (a click, or Space once the facade is a button)
 * replaces it with the iframe inside the same box, so nothing shifts, and moves the focus into the frame. Until then
 * nothing of the third party is loaded, and without this script the facade stays a link to the original address.
 */
export function ispaEmbed() {
  // `$el` inside an event handler is the element that handled the event, so the root is kept from `init`.
  let root: HTMLElement | null = null
  return {
    init(this: { $el: HTMLElement; play(event: Event): void }) {
      root = this.$el
      const facade = root.querySelector<HTMLElement>('[data-part="facade"]')
      if (!facade) return
      facade.setAttribute('role', 'button')
      facade.addEventListener('keydown', (event) => {
        if (event.key === ' ') this.play(event)
      })
    },
    play(event: Event) {
      event.preventDefault()
      const box = root?.querySelector<HTMLElement>('[data-part="box"]')
      if (!root || !box || !box.querySelector('[data-part="facade"]')) return
      const frame = document.createElement('iframe')
      frame.className = root.dataset.frameClass ?? ''
      frame.src = root.dataset.frameSrc ?? ''
      frame.title = root.dataset.title ?? ''
      if (root.dataset.allow) frame.setAttribute('allow', root.dataset.allow)
      frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
      frame.setAttribute('allowfullscreen', '')
      frame.dataset.part = 'frame'
      box.replaceChildren(frame)
      box.dataset.state = 'loaded'
      frame.focus()
    },
  }
}
