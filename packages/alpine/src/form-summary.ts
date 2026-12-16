import { requestReveal } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

/** `user[name]` and `tags[]` as the dot path the Laravel error bag uses (`user.name`, `tags`). */
const dotName = (name: string) => name.replace(/\[\]/g, '').replace(/\[/g, '.').replace(/\]/g, '').replace(/^\.+|\.+$/g, '')

/**
 * `x-data="ispaFormSummary"` on the error summary of `<x-ispa::form error-summary>`. The server renders the box from
 * the error bag, with a link `a[data-field]` for each field. This takes the focus to the box heading on load, points
 * each link at the id of its control, and on a click shows the control (a closed panel opens, an inactive tab is
 * chosen, through `ispa:reveal`) and focuses it.
 */
export function ispaFormSummary() {
  let stop: (() => void) | null = null
  return {
    init(this: Magics) {
      const root = this.$el
      const form = root.closest('form')
      const control = (field: string): HTMLElement | null =>
        Array.from(form?.querySelectorAll<HTMLElement>('input:not([type="hidden"]), select, textarea') ?? []).find((el) => dotName((el as HTMLInputElement).name ?? '') === field) ??
        document.getElementById(field)

      root.querySelectorAll<HTMLAnchorElement>('a[data-field]').forEach((link) => {
        const target = control(link.dataset.field ?? '')
        if (target?.id) link.setAttribute('href', `#${target.id}`)
      })
      const onClick = (event: Event) => {
        const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[data-field]')
        if (!link || !root.contains(link)) return
        const target = control(link.dataset.field ?? '')
        if (!target) return
        event.preventDefault()
        requestReveal(target)
        target.focus()
      }
      root.addEventListener('click', onClick)
      stop = () => root.removeEventListener('click', onClick)
      // The server shows the box after a failed submit: a screen reader reads its heading first.
      void this.$nextTick(() => root.querySelector<HTMLElement>('[data-part="summary-title"]')?.focus())
    },
    destroy() {
      stop?.()
      stop = null
    },
  }
}
