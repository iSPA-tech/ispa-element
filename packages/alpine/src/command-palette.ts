import { createListbox, filterCommands, keepFocus, matchesHotkey, safeHref } from '@ispa-tech/element-core'
import { lockBodyScroll } from './dialog.ts'
import { onEscape, openLayer } from './layers.ts'

export type CommandPaletteOptions = {
  /** Key that opens and closes it, such as `mod+k`; empty turns it off. */
  hotkey?: string
}

type Entry = { el: HTMLElement; id: string; label: string; keywords: string[]; group: HTMLElement }

/**
 * `x-data="ispaCommandPalette({ hotkey })"` on the root of a `<x-ispa::command-palette>`. The results are written by
 * the server: `[data-part="option"]` rows (`data-id`, `data-label`, optional `data-keywords` split by `|`, `data-href`)
 * inside `[data-part="group"]` boxes, next to a `[data-part="input"]` combobox, a `[data-part="empty"]` text and the
 * `[data-part="listbox"]` inside a `<dialog data-part="dialog">`. Typing hides the rows that do not match (accents
 * ignored) and puts the best matches first; the groups follow the order they are first seen. The root listens for the
 * `ispa-command-palette` event on the window (`detail: { open }` or none to toggle). Choosing a row raises
 * `ispa-select` (`detail: { id, label, href }`), closes and follows its `data-href`.
 */
export function ispaCommandPalette(options: CommandPaletteOptions = {}) {
  const hotkey = options.hotkey ?? 'mod+k'
  let root: HTMLElement | null = null
  let dialog: HTMLDialogElement | null = null
  let input: HTMLInputElement | null = null
  let unlock: (() => void) | null = null
  let leaveLayer: (() => void) | null = null
  let pressed: EventTarget | null = null
  let giveBack: ReturnType<typeof keepFocus> | null = null
  let onHotkey: ((event: KeyboardEvent) => void) | null = null
  let entries: Entry[] = []
  let shown: Entry[] = []
  const box = createListbox({ count: () => shown.length, onSelect: (index) => choose(shown[index]!.el) })

  const editable = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

  function paint(active: number) {
    shown.forEach((entry, index) => entry.el.setAttribute('aria-selected', index === active ? 'true' : 'false'))
    entries.filter((entry) => !shown.includes(entry)).forEach((entry) => entry.el.setAttribute('aria-selected', 'false'))
    const current = active >= 0 ? shown[active] : undefined
    if (current) {
      input?.setAttribute('aria-activedescendant', current.el.id)
      current.el.scrollIntoView?.({ block: 'nearest' })
    } else input?.removeAttribute('aria-activedescendant')
  }
  box.subscribe(paint)

  function filter(query: string) {
    const found = filterCommands(entries.map((entry) => ({ label: entry.label, keywords: entry.keywords, entry })), query).map((item) => item.entry)
    const order: HTMLElement[] = []
    for (const entry of found) if (!order.includes(entry.group)) order.push(entry.group)
    const list = root?.querySelector<HTMLElement>('[data-part="listbox"]')
    // Groups in the order they are first seen, rows inside a group in rank order.
    for (const group of order) {
      list?.append(group)
      for (const entry of found.filter((e) => e.group === group)) group.append(entry.el)
    }
    const groups = new Set(entries.map((entry) => entry.group))
    for (const group of groups) group.hidden = !order.includes(group)
    for (const entry of entries) entry.el.hidden = !found.includes(entry)
    shown = order.flatMap((group) => found.filter((entry) => entry.group === group))
    const empty = root?.querySelector<HTMLElement>('[data-part="empty"]')
    if (empty) empty.hidden = shown.length > 0
    if (list) list.hidden = shown.length === 0
    box.reset()
    if (shown.length > 0) box.setActive(0)
    else paint(-1)
  }

  function choose(el: HTMLElement) {
    const href = safeHref(el.dataset.href) ?? ''
    root?.dispatchEvent(new CustomEvent('ispa-select', { detail: { id: el.dataset.id ?? '', label: el.dataset.label ?? '', href }, bubbles: true }))
    close()
    if (href) window.location.assign(href)
  }

  function open() {
    if (!dialog || dialog.hasAttribute('open')) return
    giveBack = keepFocus(dialog)
    dialog.showModal()
    unlock = lockBodyScroll()
    // On the layer stack, so Escape closes the palette and not the modal under it.
    const leave = openLayer(dialog)
    const stop = onEscape(dialog, close)
    leaveLayer = () => {
      stop()
      leave()
    }
    if (input) input.value = ''
    filter('')
    input?.focus()
    root?.dispatchEvent(new CustomEvent('ispa-open', { bubbles: true }))
  }
  function close() {
    if (!dialog?.hasAttribute('open')) return
    dialog.close()
    leaveLayer?.()
    unlock?.()
    leaveLayer = unlock = null
    giveBack?.()
    giveBack = null
    root?.dispatchEvent(new CustomEvent('ispa-close', { bubbles: true }))
  }

  return {
    init(this: { $el: HTMLElement }) {
      root = this.$el
      dialog = root.querySelector<HTMLDialogElement>('[data-part="dialog"]')
      input = root.querySelector<HTMLInputElement>('[data-part="input"]')
      let n = 0
      entries = [...root.querySelectorAll<HTMLElement>('[data-part="option"]')].map((el) => {
        if (!el.id) el.id = `${input?.getAttribute('aria-controls') || 'ispa-command'}-opt-${n++}`
        return {
          el,
          id: el.dataset.id ?? '',
          label: el.dataset.label ?? el.textContent ?? '',
          keywords: (el.dataset.keywords ?? '').split('|').filter(Boolean),
          group: el.closest<HTMLElement>('[data-part="group"]') ?? el.parentElement!,
        }
      })
      shown = [...entries]
      if (hotkey) {
        onHotkey = (event) => {
          if (!matchesHotkey(event, hotkey)) return
          // A hotkey with no Ctrl or Cmd must not steal the key from a field.
          if (!event.ctrlKey && !event.metaKey && editable(event.target)) return
          event.preventDefault()
          if (dialog?.hasAttribute('open')) close()
          else open()
        }
        document.addEventListener('keydown', onHotkey)
      }
    },
    destroy() {
      if (onHotkey) document.removeEventListener('keydown', onHotkey)
      onHotkey = null
      if (dialog?.hasAttribute('open')) dialog.close()
      leaveLayer?.()
      unlock?.()
      leaveLayer = unlock = null
      giveBack?.(true)
      giveBack = null
    },
    open,
    close,
    toggle(detail?: { open?: boolean }) {
      const want = typeof detail?.open === 'boolean' ? detail.open : !dialog?.hasAttribute('open')
      if (want) open()
      else close()
    },
    filter,
    choose,
    hover(el: HTMLElement) {
      const index = shown.findIndex((entry) => entry.el === el)
      if (index >= 0) box.setActive(index)
    },
    onKey(event: KeyboardEvent) {
      box.onKeydown(event)
    },
    // The browser would close the dialog on Escape behind the page's back: it is prevented and handled here.
    onCancel(event: Event) {
      event.preventDefault()
      close()
    },
    // A press and a click that are both on the dark area (the dialog itself) close it; a drag out of the box does not.
    onMousedown(event: MouseEvent) {
      pressed = event.target
    },
    onMaskClick(event: MouseEvent) {
      const began = pressed
      pressed = null
      if (event.target === dialog && (began === null || began === dialog)) close()
    },
  }
}
