export type ActionBarOptions = {
  /** `unsaved` or `bulk`: only `bulk` rewrites its message from a count. */
  variant?: string
}

export type ActionBarDetail = { open?: boolean; count?: number; id?: string }

/**
 * `x-data="ispaActionBar({ variant })"` plus `x-on:ispa-action-bar.window="update($event.detail)"` on the root of
 * an `<x-ispa::action-bar>`. The server writes the root `hidden` and `inert`; the page opens, closes or updates it
 * with `$dispatch('ispa-action-bar', { open, count, id })` (`id` is optional and, when given, must be the root's
 * own id). It never takes focus and does not handle Escape: the page decides how to leave the state.
 */
export function ispaActionBar(options: ActionBarOptions = {}) {
  return {
    open: false,
    update(this: { $el: HTMLElement; open: boolean }, detail: ActionBarDetail = {}) {
      const root = this.$el
      if (detail.id && detail.id !== root.id) return
      if (typeof detail.open === 'boolean') {
        this.open = detail.open
        root.hidden = !detail.open
        if (detail.open) root.removeAttribute('inert')
        else root.setAttribute('inert', '')
      }
      if (options.variant === 'bulk' && detail.count !== undefined) {
        const n = Number.isFinite(detail.count) ? detail.count : 0
        const message = root.querySelector('[data-part="message"]')
        // Only the default text is a count; the page's own words stay.
        if (message && root.dataset.ownMessage === undefined) message.textContent = (root.dataset.selectedLabel ?? '{n} selected').replace('{n}', String(n))
      }
    },
  }
}
