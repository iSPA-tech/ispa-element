import { addMonths, dayKey, moveDay } from '@ispa-tech/element-core'

const STORE = 'ispaCalendarFocus'

/**
 * `x-data="ispaCalendar()"` on the root of a `<x-ispa::calendar>`. The root carries `data-href` (the month link with `__MONTH__` in
 * place of the month), `data-month` and `data-week-start`; the grid is a `[data-part="grid"]` of `td[data-date]` cells and, when the
 * calendar is selectable, each has a `button[data-part="date"]`. The month works with no script: previous, next and today are plain links.
 *
 * What the script adds:
 * - The root raises `calendar-month` (`detail.month`) when a month link is used or the keyboard leaves the month, and
 *   `calendar-select` (`detail.date`) when a date is chosen. `calendar-month` can be cancelled: the page then handles the change itself.
 * - Keyboard on a date, with one tab stop: arrows move a day or a week, Home and End go to the start or end of the week,
 *   PageUp and PageDown change the month, Enter and Space select (the button's own click). Moving into another month loads
 *   that month through the same link and puts the focus back on the date.
 */
export function ispaCalendar() {
  let root: HTMLElement | null = null
  const buttons = () => [...(root?.querySelectorAll<HTMLButtonElement>('button[data-part="date"]') ?? [])]
  const buttonOf = (date: string) => buttons().find((b) => b.dataset.date === date)
  const month = () => root?.dataset.month ?? ''
  const weekStart = () => Number(root?.dataset.weekStart ?? 1)
  const local = (date: string) => new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8)))
  const emit = (name: string, detail: Record<string, string>, cancelable = false) => root!.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, cancelable }))

  function stop(button: HTMLElement) {
    for (const b of buttons()) b.tabIndex = b === button ? 0 : -1
  }

  function load(target: string, date: string) {
    if (!emit('calendar-month', { month: target, date }, true)) return
    try {
      sessionStorage.setItem(STORE, date)
    } catch {
      // Private windows can refuse storage; the month still loads, only the focus is not restored.
    }
    const template = root?.dataset.href
    if (template) location.assign(template.replace('__MONTH__', target))
  }

  function onKeydown(event: KeyboardEvent) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-part="date"]')
    if (!button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const from = local(button.dataset.date!)
    const paged = event.key === 'PageUp' || event.key === 'PageDown'
    const target = paged ? addMonths(from, event.key === 'PageUp' ? -1 : 1) : moveDay(event, from, weekStart())
    if (!target) return
    event.preventDefault()
    const date = dayKey(target)
    if (date.slice(0, 7) !== month()) return load(date.slice(0, 7), date)
    const next = buttonOf(date)
    if (!next) return
    stop(next)
    next.focus()
  }

  function onClick(event: MouseEvent) {
    const target = event.target as HTMLElement
    const link = target.closest<HTMLAnchorElement>('[data-part="nav"] a[data-month]')
    if (link) {
      if (!emit('calendar-month', { month: link.dataset.month!, date: '' }, true)) event.preventDefault()
      return
    }
    const button = target.closest<HTMLButtonElement>('button[data-part="date"]')
    if (!button) return
    for (const b of buttons()) b.setAttribute('aria-pressed', b === button ? 'true' : 'false')
    stop(button)
    emit('calendar-select', { date: button.dataset.date! })
  }

  return {
    init(this: { $el: HTMLElement }) {
      root = this.$el
      root.addEventListener('keydown', onKeydown)
      root.addEventListener('click', onClick)
      try {
        const date = sessionStorage.getItem(STORE)
        if (date) {
          sessionStorage.removeItem(STORE)
          const button = buttonOf(date)
          if (button) {
            stop(button)
            button.focus()
          }
        }
      } catch {
        // Storage is not available: nothing to restore.
      }
    },
    destroy() {
      root?.removeEventListener('keydown', onKeydown)
      root?.removeEventListener('click', onClick)
    },
  }
}

