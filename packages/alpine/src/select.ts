import { anchorTo, createListbox, type ListboxController, isImeKey, createComposition, plainText, readsSame, labelText } from '@ispa-tech/element-core'
import { createRemote, type RemoteItem, type RemoteOptions } from './select-remote.ts'
import type { Magics } from './types.ts'

export type SelectOptions = {
  /** The chosen value; the list of chosen values when `multiple`. */
  value?: string | string[] | null
  multiple?: boolean
  /** Several values plus what the person types. */
  tags?: boolean
  /** The person can type in the field to filter the options. */
  searchable?: boolean
  /** Name of the hidden inputs, one for each value. Without it no input is written. */
  name?: string | null
  disabled?: boolean
  /** A single value can be emptied: with the clear button, or with Backspace or Delete while the list is closed. */
  allowClear?: boolean
  /** Characters that end a tag while typing or pasting (tags mode). */
  separators?: string[]
  /** What the filter reads: the option's `value` or its `label`. Default `value`. */
  filterProp?: string
  /** Some option has a second line or an avatar (`data-description`, a `tag-avatar-template`): the search also reads label and description. */
  rich?: boolean
  /** The options come from a server, page by page, for the text that is typed. `data-remote` on the root is the address when it changes. */
  remote?: RemoteOptions | null
}

type Entry = { el: HTMLElement; value: string; label: string; disabled: boolean; group: string; description?: string; created?: boolean }

const tokens = (classes: string | undefined) => (classes ?? '').split(/\s+/).filter(Boolean)

/** The one place the list is put beside the field; the floating helper can be swapped here. */
const place = (trigger: Element, panel: HTMLElement) => anchorTo(trigger, panel, { placement: 'bottom-start', offset: 4 })

/**
 * `x-data="ispaSelect({ value, multiple, tags, searchable, name, ... })"` on the root of the `select` combobox.
 * Mirrors `i-select`: the markup is in its final state (the chosen value or tags, one hidden input for each value, the
 * list closed). Alpine opens the list, moves through it with the arrows, filters it while typing, and writes the
 * hidden inputs, the tags and the chosen text on every change. The parts are found by `data-part`: `selector`,
 * `input`, `value`, `value-text` (the chosen labels, which describe the input), `placeholder`, `tag-list`, `tag-template`, `listbox` (the `[role="listbox"]`), `rows`, `group`,
 * `empty`, `option-template`; each option is a `[role="option"]` with `data-value`, `data-label` and `data-group`
 * (and `data-description` for a second line; a `tag-avatar-template` inside an option is the avatar of its tag).
 * Bind the value with `x-modelable="model"` on the same element; a `change` event carries the new value in `detail`,
 * a `search` event the typed text.
 */
export function ispaSelect(options: SelectOptions = {}) {
  const multiple = options.multiple === true || options.tags === true
  const tags = options.tags === true
  const searchable = options.searchable === true || tags
  const disabled = options.disabled === true
  const filterProp = options.filterProp === 'label' ? 'label' : 'value'

  // DOM nodes and controllers live in plain variables: Alpine makes component state reactive, and a proxied node
  // breaks native method calls.
  let root: HTMLElement
  let input: HTMLInputElement | null = null
  let panel: HTMLElement | null = null
  let rowsEl: HTMLElement | null = null
  let entries: Entry[] = []
  let visible: Entry[] = []
  let created: Entry | null = null
  let search = ''
  let isOpen = false
  let active = -1
  let listbox: ListboxController
  let stopAnchor: (() => void) | null = null
  let stopListbox: (() => void) | null = null
  let stopListening: (() => void) | null = null
  let takeText: () => void = () => {}
  // While an input method composes, the text is shown and filters the list, but the page is asked only at a pause: it is not finished. This is the text before.
  const composition = createComposition()
  let untold: string | null = null
  let read: () => string[] = () => []
  let write: (values: string[]) => void = () => {}

  const part = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-part="${name}"]`)
  /** The options that were chosen from a list of a server that is gone, or came with the page: they keep their label. */
  const known = new Map<string, Entry>()
  const entryOf = (value: string) => entries.find((entry) => entry.value === value) ?? known.get(value)
  const labelOf = (value: string) => entryOf(value)?.label ?? value

  // ---- options of a server ---------------------------------------------------------------------------------------

  const remote = options.remote ? createRemote(options.remote, () => root.dataset.remote || options.remote!.url, showRemote) : null
  let drawn: RemoteItem[] = []
  /** The options in the list are for another text: they are drawn faint and cannot be taken. */
  const stale = () => remote !== null && !remote.fits()

  function drawRow(item: RemoteItem, index: number): Entry | null {
    const el = root.querySelector<HTMLTemplateElement>('template[data-part="row-template"]')?.content.firstElementChild?.cloneNode(true) as HTMLElement | undefined
    if (!el) return null
    el.id = `${panel?.id}-option-${index}`
    el.dataset.value = item.value
    el.dataset.label = item.label
    if (item.disabled) {
      el.setAttribute('aria-disabled', 'true')
      el.classList.add(...tokens(panel?.dataset.classDisabled))
    }
    // As text, never as HTML: names come from anybody.
    const content = el.querySelector('[data-part="option-content"]')
    if (content) content.textContent = item.label
    const second = el.querySelector<HTMLElement>('[data-part="option-description"]')
    if (second) {
      second.textContent = item.description
      second.hidden = item.description === ''
    }
    return { el, value: item.value, label: item.label, disabled: item.disabled, group: '', description: item.description }
  }

  function showRemote() {
    if (!remote || !rowsEl) return
    const { state, items } = remote
    if (items !== drawn) {
      // The next page is added under the rows, and the active one stays.
      const kept = drawn.length > 0 && items[0] === drawn[0] ? drawn.length : 0
      if (!kept) listbox.setActive(-1)
      entries.slice(kept).forEach(({ el }) => el.remove())
      entries = [...entries.slice(0, kept), ...items.slice(kept).flatMap((item, i) => drawRow(item, kept + i) ?? [])]
      rowsEl.append(...entries.slice(kept).map(({ el }) => el))
      drawn = items
      visible = entries
      mark(read())
      if (!kept && isOpen) {
        const first = read()[0]
        listbox.setActive(search.trim() ? visible.findIndex((entry) => !entry.disabled) : multiple || first === undefined ? -1 : visible.findIndex((entry) => entry.value === first))
      }
    }
    const texts = options.remote!.texts
    const failed = state === 'failed' || state === 'failed-more'
    const say = failed ? texts.error : state === 'short' ? texts.short : state === 'more' || (state === 'loading' && !visible.length) ? texts.loading : state === 'ready' && !visible.length ? emptyText : ''
    const note = part('empty')
    if (note) {
      note.textContent = say
      note.hidden = say === ''
      note.toggleAttribute('data-failed', failed)
    }
    const live = part('live')
    if (live && live.textContent !== say) live.textContent = isOpen ? say : ''
    root.toggleAttribute('data-stale', stale())
    if (state === 'loading' || state === 'more') input?.setAttribute('aria-busy', 'true')
    else input?.removeAttribute('aria-busy')
    if (stale()) listbox.setActive(-1)
    nearEnd()
  }
  /** Asks for the next page before the person is at the end of the list. */
  function nearEnd() {
    if (isOpen && panel && panel.clientHeight > 0 && panel.scrollTop + panel.clientHeight > panel.scrollHeight - 96) remote?.more()
  }
  let emptyText = ''

  function readEntries() {
    entries = Array.from(panel?.querySelectorAll<HTMLElement>('[role="option"]:not([data-created])') ?? []).map((el) => ({
      el,
      value: el.dataset.value ?? '',
      label: el.dataset.label ?? '',
      disabled: el.getAttribute('aria-disabled') === 'true',
      group: el.dataset.group ?? '',
      description: el.dataset.description ?? '',
    }))
  }

  // ---- the list: filter, active option ---------------------------------------------------------------------------

  /** Whether a typed text is the name of an option, also when one of them is written with its marks apart from the letters. */
  const isNamed = (entry: Entry, text: string) => readsSame(entry.value, text) || readsSame(entry.label, text)
  const matches = (entry: Entry, text: string) => {
    const needle = plainText(text)
    if (plainText(filterProp === 'label' ? entry.label : entry.value).includes(needle)) return true
    // With a second line or an avatar, an option is also found by its label and its description (a username).
    return options.rich === true && plainText(`${entry.label}\n${entry.description ?? ''}`).includes(needle)
  }

  function updateCreated(text: string) {
    const need = tags && text !== '' && !entries.some((entry) => isNamed(entry, text))
    if (!need) {
      created?.el.remove()
      created = null
      return
    }
    if (!created) {
      const template = panel?.querySelector<HTMLTemplateElement>('template[data-part="option-template"]')
      const el = template?.content.firstElementChild?.cloneNode(true) as HTMLElement | undefined
      if (!el || !rowsEl) return
      el.id = `${panel?.id}-option-created`
      rowsEl.prepend(el)
      created = { el, value: text, label: text, disabled: false, group: '', created: true }
    }
    created.value = created.label = text
    created.el.dataset.value = created.el.dataset.label = text
    const content = created.el.querySelector('[data-part="option-content"]')
    if (content) content.textContent = text
  }

  function applyFilter() {
    if (remote) return
    const text = search.trim()
    updateCreated(text)
    const shown = entries.filter((entry) => !(searchable && text && !matches(entry, text)))
    visible = created ? [created, ...shown] : shown
    const set = new Set(visible)
    for (const entry of entries) entry.el.hidden = !set.has(entry)
    for (const heading of root.querySelectorAll<HTMLElement>('[data-part="group"]')) {
      heading.hidden = !visible.some((entry) => entry.group === heading.dataset.groupLabel)
    }
    const empty = part('empty')
    if (empty) empty.hidden = visible.length > 0
    // The list changed under the active option: start again at the first match.
    const keep = active >= 0 && active < visible.length && !visible[active]!.disabled
    listbox.setActive(-1)
    if (isOpen && (text || keep)) listbox.onKeydown(new KeyboardEvent('keydown', { key: 'Home' }))
  }

  function paintActive(index: number) {
    active = index
    const on = tokens(panel?.dataset.classActive)
    visible.forEach((entry, i) => {
      for (const name of on) entry.el.classList.toggle(name, i === index && !entry.disabled)
    })
    const el = visible[index]?.el
    if (el && isOpen) {
      input?.setAttribute('aria-activedescendant', el.id)
      el.scrollIntoView?.({ block: 'nearest' })
      if (index === visible.length - 1) remote?.more()
    } else input?.removeAttribute('aria-activedescendant')
  }

  // ---- value -----------------------------------------------------------------------------------------------------

  /** Which options are chosen. */
  function mark(chosen: string[]) {
    const picked = new Set(chosen)
    const on = tokens(panel?.dataset.classChosen)
    for (const entry of entries) {
      const yes = picked.has(entry.value)
      entry.el.setAttribute('aria-selected', yes ? 'true' : 'false')
      for (const name of on) entry.el.classList.toggle(name, yes)
      entry.el.querySelector<HTMLElement>('[data-part="check"]')?.classList.toggle('hidden', !yes)
    }
  }

  /** Write the value to the markup: option states, hidden inputs, tags, the chosen text. */
  function sync() {
    const chosen = read()
    mark(chosen)
    if (remote) root.dataset.known = JSON.stringify(chosen.flatMap((value) => entryOf(value) ?? []).map(({ el: _, ...entry }) => entry))
    if (chosen.length) root.setAttribute('data-has-value', '')
    else root.removeAttribute('data-has-value')

    if (options.name && !disabled) {
      for (const old of root.querySelectorAll('[data-part="value-input"]')) old.remove()
      for (const value of multiple ? chosen : [chosen[0] ?? '']) {
        const hidden = document.createElement('input')
        hidden.type = 'hidden'
        hidden.name = options.name
        hidden.value = value
        hidden.dataset.part = 'value-input'
        root.append(hidden)
      }
    }

    if (held) return syncText()
    if (multiple) {
      const list = part('tag-list')
      const template = root.querySelector<HTMLTemplateElement>('template[data-part="tag-template"]')
      const proto = template?.content.firstElementChild
      if (list && proto) {
        list.replaceChildren(
          ...chosen.map((value) => {
            const tag = proto.cloneNode(true) as HTMLElement
            tag.dataset.value = value
            const label = tag.querySelector('[data-part="tag-label"]')
            if (label) label.textContent = labelOf(value)
            // An option with an avatar brings the small one for its tag.
            const avatar = entryOf(value)?.el.querySelector<HTMLTemplateElement>('template[data-part="tag-avatar-template"]')?.content.firstElementChild
            if (avatar) tag.prepend(avatar.cloneNode(true))
            return tag
          }),
        )
      }
    } else {
      const shown = part('value')
      const content = shown?.firstElementChild
      if (content) {
        const source = chosen[0] === undefined ? null : entryOf(chosen[0])?.el.querySelector('[data-part="option-content"]')
        if (source) content.innerHTML = source.innerHTML
        else content.textContent = chosen[0] === undefined ? '' : labelOf(chosen[0])
      }
    }
    const spoken = part('value-text')
    if (spoken) spoken.textContent = chosen.map(labelOf).join(', ')
    syncText()
  }

  /** The chosen text and the placeholder give way to typed text. */
  function syncText() {
    const has = read().length > 0
    const value = part('value')
    if (value) value.hidden = !has || search !== ''
    const placeholder = part('placeholder')
    if (placeholder) placeholder.hidden = has || search !== '' || !placeholder.textContent?.trim()
  }

  function commit(values: string[], self: Magics) {
    write(values)
    self.$dispatch('change', multiple ? values : (values[0] ?? null))
  }

  // ---- open and close --------------------------------------------------------------------------------------------

  const onOutside = (event: Event) => {
    const target = event.target as Node
    if (!root.contains(target)) leave(true)
  }

  function open() {
    if (isOpen || disabled || !panel) return
    isOpen = true
    panel.hidden = false
    root.setAttribute('data-open', '')
    input?.setAttribute('aria-expanded', 'true')
    // The list has the name of the field, not only its placeholder.
    const label = input?.hasAttribute('aria-label') ? undefined : labelText(input)
    if (label) panel?.setAttribute('aria-label', label)
    document.addEventListener('pointerdown', onOutside, true)
    // Start on the chosen option, so the list opens where the value is. With text typed, on the first match.
    const first = read()[0]
    const at = search.trim()
      ? visible.findIndex((entry) => !entry.disabled)
      : multiple || first === undefined
        ? -1
        : visible.findIndex((entry) => entry.value === first && !entry.disabled)
    listbox.setActive(-1)
    listbox.setActive(at)
    panel.style.minWidth = `${root.getBoundingClientRect().width}px`
    stopAnchor = place(root, panel)
    paintActive(listbox.active)
    if (!search.trim()) remote?.ask('', true)
    nearEnd()
  }

  function close() {
    if (!isOpen || !panel) return
    isOpen = false
    panel.hidden = true
    delete panel.dataset.placement
    root.removeAttribute('data-open')
    input?.setAttribute('aria-expanded', 'false')
    input?.removeAttribute('aria-activedescendant')
    document.removeEventListener('pointerdown', onOutside, true)
    stopAnchor?.()
    stopAnchor = null
    listbox.reset()
    setSearch('', false)
    remote?.stop()
    showRemote()
  }

  /** The person goes on elsewhere: a tag that was typed and not entered is taken. Closing alone, as Escape does, drops the text. */
  function leave(pressed = false) {
    if (pressed && tags && input?.value.trim()) {
      held = true
      RELEASES.forEach((type) => document.addEventListener(type, onRelease, true))
    }
    takeText()
    close()
  }
  // A new tag can make the field higher and move what is under it. With the press that leaves the field the value and the hidden inputs change at once,
  // and the tag is drawn when the press has ended: a button would not be under the pointer any more and get no click.
  let held = false
  const RELEASES = ['pointerup', 'pointercancel', 'mouseup', 'dragend'] as const
  const unwait = () => RELEASES.forEach((type) => document.removeEventListener(type, onRelease, true))
  const onRelease = () =>
    void setTimeout(() => {
      unwait()
      if (!held) return
      held = false
      sync()
    })

  // ---- typing ----------------------------------------------------------------------------------------------------

  function setSearch(text: string, notify: boolean, self?: Magics, holds = false) {
    const before = untold
    // A choice, or the list closes: nobody waits for this text any more.
    if (!notify) {
      untold = null
      composition.forget()
    }
    if (search === text && !(notify && before !== null && !holds)) return
    untold = notify && holds ? (before ?? search) : null
    if (untold !== null && text !== untold) composition.paused(() => setSearch(text, true, self))
    else composition.forget()
    if (search !== text) {
      search = text
      if (input && input.value !== text) input.value = text
      syncText()
      applyFilter()
      // A choice among several leaves the list open: it shows the first options again.
      if (!notify && isOpen) remote?.ask('', true)
    }
    if (notify && !holds && text !== before && (isOpen || text)) remote?.ask(text.trim())
    if (notify && !holds && text !== before) self?.$dispatch('search', text)
  }

  /** In tags mode a separator ends a tag: "mango, lime," becomes two tags at once. */
  function splitTokens(text: string, self: Magics): string | null {
    const marks = options.separators ?? []
    if (!tags || !marks.some((mark) => text.includes(mark))) return null
    const pieces = text.split(new RegExp(`[${marks.map((mark) => mark.replace(/[-\\^\]]/g, '\\$&')).join('')}]`))
    const rest = pieces.pop() ?? ''
    const added = pieces.map((piece) => piece.trim()).filter(Boolean)
    if (added.length) {
      const next = read()
      for (const piece of added) {
        const value = entries.find((entry) => isNamed(entry, piece))?.value ?? piece
        if (!next.includes(value)) next.push(value)
      }
      commit(next, self)
    }
    return rest.trim() ? rest : ''
  }

  return {
    model: (options.value ?? (multiple ? [] : null)) as string | string[] | null,

    /** Show the value, and drop what was typed. */
    repaint() {
      setSearch('', false)
      sync()
    },

    init(this: Magics & { model: string | string[] | null }) {
      root = this.$el
      const self = this as Magics & { model: string | string[] | null }
      input = part<HTMLInputElement>('input')
      panel = part('listbox') ?? root.querySelector<HTMLElement>('[role="listbox"]')
      rowsEl = panel?.querySelector<HTMLElement>('[data-part="rows"]') ?? null
      readEntries()
      emptyText = part('empty')?.textContent?.trim() ?? ''
      if (remote) {
        // What came with the page are the chosen ones, for their labels.
        for (const entry of entries) known.set(entry.value, entry)
        // The same markup again, moved or from the cache of a router: its rows are gone, and `data-known` has them.
        for (const entry of JSON.parse(root.dataset.known ?? '[]') as Entry[]) if (!known.has(entry.value)) known.set(entry.value, { ...entry, el: document.createElement('div') })
        entries = []
        rowsEl?.replaceChildren()
      }

      read = () => {
        const model = self.model
        // An empty text is a value only when an option has it ("All"); otherwise it means nothing chosen.
        if (model === null || model === undefined || (model === '' && !entryOf(''))) return []
        return (Array.isArray(model) ? [...model] : [model]).map(String)
      }
      write = (values) => {
        self.model = multiple ? values : (values[0] ?? null)
        sync()
      }

      listbox = createListbox({
        count: () => visible.length,
        isDisabled: (index) => visible[index]?.disabled === true,
        label: (index) => visible[index]?.label ?? '',
        onSelect: (index) => choose(visible[index]!),
      })
      stopListbox = listbox.subscribe(paintActive)
      visible = [...entries]

      const remove = (value: string) => commit(read().filter((item) => item !== value), self)
      function choose(entry: Entry) {
        if (entry.disabled || disabled || stale()) return
        if (remote) known.set(entry.value, entry)
        const chosen = read()
        if (!multiple) {
          if (!chosen.includes(entry.value)) commit([entry.value], self)
          close()
          return
        }
        commit(chosen.includes(entry.value) ? chosen.filter((item) => item !== entry.value) : [...chosen, entry.value], self)
        setSearch('', false)
        input?.focus()
      }

      // In tags mode the typed text becomes a tag, as with Enter. One that is there already, or names a disabled option, is dropped.
      takeText = () => {
        // From the input itself: a reset of the form empties it.
        const text = input?.value.trim() ?? ''
        if (!tags || !text || disabled) return
        setSearch('', false)
        const entry = entries.find((item) => isNamed(item, text))
        const value = entry?.value ?? text
        if (!entry?.disabled && !read().includes(value)) commit([...read(), value], self)
      }

      const onKeydown = (event: KeyboardEvent) => {
        if (disabled || isImeKey(event)) return
        const key = event.key
        const removeLast = () => {
          const chosen = read()
          if (multiple && search === '' && chosen.length) remove(chosen[chosen.length - 1]!)
        }
        if (!isOpen) {
          if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || (key === ' ' && !searchable)) {
            event.preventDefault()
            open()
            // An arrow also moves: the list opens with an option ready for Enter.
            if (key !== 'Enter' && key !== ' ' && active < 0) listbox.onKeydown(event)
          }
          if ((key === 'Backspace' || key === 'Delete') && !multiple && options.allowClear && read().length) {
            event.preventDefault()
            commit([], self)
          } else if (key === 'Backspace') removeLast()
          return
        }
        if (key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          close()
          return
        }
        if (key === 'Tab') return leave()
        if (key === 'Backspace') return removeLast()
        if (key === 'Enter' && active < 0) {
          event.preventDefault()
          remote?.retry()
          return
        }
        if (key === 'ArrowDown' && active >= 0 && active === visible.length - 1 && remote?.further) {
          event.preventDefault()
          remote.more()
          return remote.retry()
        }
        if (stale() && (key === 'ArrowDown' || key === 'ArrowUp')) return event.preventDefault()
        // Home and End move the caret in a field the person types in.
        if (searchable && (key === 'Home' || key === 'End') && search === '') return void listbox.onKeydown(event)
        if (listbox.onKeydown(event)) return
        // A field that cannot be typed in: a letter jumps to the option that starts with it.
        if (!searchable && key.length === 1 && key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) listbox.typeahead(key)
      }
      const onInput = (event: Event) => {
        if (!searchable || !input) return
        const holds = composition.holds(event)
        const rest = holds ? null : splitTokens(input.value, self)
        if (rest !== null) input.value = rest
        setSearch(input.value, true, self, holds)
        open()
      }
      const onCompositionEnd = (event: Event) => {
        composition.end()
        // A choice or a press outside has emptied the field by then.
        if (untold !== null || search) onInput(event)
      }
      const onMouseDown = (event: MouseEvent) => {
        if (disabled) return
        const target = event.target as HTMLElement
        if (target.closest('[data-part="tag-remove"], [data-part="clear"]')) return event.preventDefault()
        if (!target.closest('[data-part="selector"]')) return
        if (target !== input) event.preventDefault()
        input?.focus()
        if (isOpen && !searchable) close()
        else open()
      }
      const onClick = (event: MouseEvent) => {
        if (disabled) return
        const target = event.target as HTMLElement
        const tag = target.closest<HTMLElement>('[data-part="tag-remove"]')
        if (tag) return remove(tag.closest<HTMLElement>('[data-part="tag"]')?.dataset.value ?? '')
        if (target.closest('[data-part="clear"]')) {
          commit([], self)
          setSearch('', true, self)
          input?.focus()
          return
        }
        if (target.closest('[data-part="empty"]')) return remote?.retry()
        const row = target.closest<HTMLElement>('[role="option"]')
        const entry = row ? (created?.el === row ? created : entries.find((item) => item.el === row)) : undefined
        if (entry) choose(entry)
      }
      const onMove = (event: MouseEvent) => {
        const row = (event.target as HTMLElement).closest<HTMLElement>('[role="option"]')
        const index = visible.findIndex((entry) => entry.el === row)
        if (index >= 0 && !stale()) listbox.setActive(index)
      }
      const keepFocus = (event: Event) => event.preventDefault()
      // Another window came to the front: the field still has the focus of this page, and a tag that is half typed stays as it is.
      const onBlur = () => (tags && input?.value.trim() && document.activeElement === input ? undefined : leave())
      // A submit that leaves the focus in the field. The hidden inputs are written at once, before the browser reads the form.
      const form = tags ? input?.form : null
      const onSubmit = () => takeText()

      root.addEventListener('mousedown', onMouseDown)
      root.addEventListener('click', onClick)
      input?.addEventListener('input', onInput)
      input?.addEventListener('compositionstart', composition.start)
      input?.addEventListener('compositionend', onCompositionEnd)
      input?.addEventListener('keydown', onKeydown)
      input?.addEventListener('blur', onBlur)
      panel?.addEventListener('mousedown', keepFocus)
      panel?.addEventListener('mousemove', onMove)
      panel?.addEventListener('scroll', nearEnd)
      form?.addEventListener('submit', onSubmit, true)
      stopListening = () => {
        form?.removeEventListener('submit', onSubmit, true)
        root.removeEventListener('mousedown', onMouseDown)
        root.removeEventListener('click', onClick)
        input?.removeEventListener('input', onInput)
        input?.removeEventListener('compositionstart', composition.start)
        input?.removeEventListener('compositionend', onCompositionEnd)
        input?.removeEventListener('keydown', onKeydown)
        input?.removeEventListener('blur', onBlur)
        panel?.removeEventListener('mousedown', keepFocus)
        panel?.removeEventListener('mousemove', onMove)
        panel?.removeEventListener('scroll', nearEnd)
      }

      // A value set from outside (`x-model`) shows the same way as one chosen here.
      this.$watch('model', () => sync())
      applyFilter()
      sync()
    },

    destroy() {
      document.removeEventListener('pointerdown', onOutside, true)
      unwait()
      remote?.stop()
      composition.forget()
      held = false
      stopAnchor?.()
      stopListbox?.()
      stopListening?.()
      stopAnchor = stopListbox = stopListening = null
    },
  }
}
