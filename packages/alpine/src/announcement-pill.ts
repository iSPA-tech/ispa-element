/** `x-data="ispaAnnouncementPill"` on the link of a Blade announcement pill: `full` is the whole text while it is cut off, for the `title`. */
export function ispaAnnouncementPill() {
  return {
    full: '',
    init(this: { $refs: Record<string, HTMLElement>; full: string }) {
      const text = this.$refs.text
      if (!text) return
      const measure = () => {
        this.full = text.scrollWidth > text.clientWidth ? text.textContent.trim() : ''
      }
      measure()
      if (typeof ResizeObserver === 'function') new ResizeObserver(measure).observe(text)
    },
  }
}
