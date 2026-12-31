/** `x-data="ispaAvatar"` on the image of a Blade avatar: an image that fails gives its place to the letters after it. */
export function ispaAvatar() {
  return {
    init(this: { $el: HTMLImageElement; $nextTick: (then: () => void) => void }) {
      const image = this.$el
      // An image that failed before Alpine started sends no event any more.
      this.$nextTick(() => {
        if (image.complete && !image.naturalWidth) image.dispatchEvent(new Event('error'))
      })
    },
    failed(this: { $el: HTMLImageElement }, event: Event) {
      const image = this.$el
      image.hidden = true
      ;(image.nextElementSibling as HTMLElement).hidden = false
      image.parentElement!.dispatchEvent(new CustomEvent('error', { bubbles: true, detail: event }))
    },
  }
}
