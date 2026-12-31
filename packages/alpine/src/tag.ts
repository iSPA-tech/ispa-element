/** `x-data="ispaTag"` on the close button of a Blade tag: the tag sends `close`, and leaves unless a listener prevents it. */
export function ispaTag() {
  return {
    close(this: { $el: HTMLElement }, event: Event) {
      const button = this.$el
      const tag = button.closest<HTMLElement>('.i-tag')
      if (!tag?.dispatchEvent(new CustomEvent('close', { bubbles: true, cancelable: true, detail: event }))) return
      const all = [...(tag.parentElement?.querySelectorAll<HTMLElement>(':scope > .i-tag > [data-part=close]') ?? [])]
      const at = all.indexOf(button)
      if (document.activeElement === button) (all[at + 1] ?? all[at - 1])?.focus()
      tag.remove()
    },
  }
}
