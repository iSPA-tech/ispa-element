/**
 * `x-data="ispaMarquee()"` on the root of a `<x-ispa::logo-marquee autoplay>`. `toggle()` flips `paused` and writes
 * `data-paused` on the root, which the loop's `group-data-[paused=true]:` utility reads. The button names come from
 * `data-pause` and `data-play` on the root, written by the server in the page language.
 */
export function ispaMarquee() {
  // `$el` inside an event handler is the element that handled the event, so the root is kept from `init`.
  let root: HTMLElement | null = null
  return {
    paused: false,
    init(this: { $el: HTMLElement }) {
      root = this.$el
    },
    toggle(this: { paused: boolean }) {
      this.paused = !this.paused
      if (root) root.dataset.paused = String(this.paused)
    },
  }
}
