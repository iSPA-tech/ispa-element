import { anchorTo, buildNodes, checkState, findNode, pathOf, searchNodes, toggleChecked, type CascaderNode, isImeKey, createComposition } from '@ispa-tech/element-core'
import { onFormReset } from './form-reset.ts'
import type { Magics } from './types.ts'

export type CascaderOptions = {
  /** Nodes as `{ value, label, disabled, children }` (the Blade view writes the field names already renamed). */
  options?: unknown[]
  /** A path of values, or with `multiple` a list of paths. */
  value?: unknown[] | null
  /** Base name of the hidden inputs: `name[]` (single), `name[0][]`, `name[1][]` (multiple). Without it nothing is written. */
  name?: string | null
  multiple?: boolean
  changeOnSelect?: boolean
  showSearch?: boolean
  allowClear?: boolean
  disabled?: boolean
}

const tokens = (classes: string | undefined) => (classes ?? '').split(/\s+/).filter(Boolean)

/**
 * `x-data="ispaCascader({ options, value, name, multiple, changeOnSelect, showSearch, allowClear, disabled })"` on the root of
 * `<x-ispa::cascader>`. Mirrors `i-cascader`: the native select of the server render is switched off and the multi-column
 * field takes over. The parts are found by `data-part`: `native`, `field`, `value`, `placeholder`, `input`, `tag-list`,
 * `tag-template`, `clear`, `inputs`, the panel (`[role="tree"]`) with `empty`, `columns` and `results`, and the
 * `row-template`; the classes of what the script builds come from `data-class-*` on the panel. Keys: ArrowDown/Up move in the column,
 * ArrowRight opens a branch, ArrowLeft goes back, Home/End, Enter (Space when the field cannot be typed in) chooses,
 * Escape closes, Backspace removes the last path of a multiple one, Backspace and Delete clear a single one. The path posts as hidden inputs; `change` (detail
 * `{ value, labels }`), `search` (detail the text) and `dropdownvisiblechange` (detail the state) fire on the root.
 */
export function ispaCascader(options: CascaderOptions = {}) {
  const multiple = options.multiple === true
  const changeOnSelect = options.changeOnSelect === true
  const searchable = options.showSearch === true
  const disabled = options.disabled === true
  const tree: CascaderNode[] = buildNodes(options.options ?? [])

  // DOM nodes and state live in plain variables: Alpine makes component state reactive, and a proxied node breaks native calls.
  let root: HTMLElement
  let input: HTMLInputElement | null = null
  let panel: HTMLElement | null = null
  let paths: unknown[][] = multiple ? ((options.value ?? []) as unknown[][]) : options.value?.length ? [options.value] : []
  let isOpen = false
  let query = ''
  let focusPath: unknown[] = []
  let searchIndex = 0
  let results: CascaderNode[] = []
  let stopAnchor: (() => void) | null = null
  let stop: (() => void) | null = null
  const nodeOf = new Map<HTMLElement, CascaderNode>()

  const part = <T extends HTMLElement>(name: string, within: ParentNode = root) => within.querySelector<T>(`[data-part="${name}"]`)
  const panelClass = (name: string) => tokens(panel?.dataset[name])
  const enabled = (list: CascaderNode[]) => list.filter((n) => !n.disabled)
  const labelOf = (node: CascaderNode) => pathOf(node).map((n) => n.label).join(' / ')
  const chosen = () => paths.map((p) => findNode(tree, p)).filter((n): n is CascaderNode => n !== null)
  const searching = () => searchable && query.trim() !== ''
  const dispatch = (name: string, detail: unknown) => root.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }))

  function columns(): CascaderNode[][] {
    const cols: CascaderNode[][] = [tree]
    let level = tree
    for (const value of focusPath) {
      const node = level.find((n) => n.value === value)
      if (!node?.children.length) break
      cols.push(node.children)
      level = node.children
    }
    return cols
  }
  const highlight = (): CascaderNode | null => (searching() ? (results[searchIndex] ?? null) : findNode(tree, focusPath))

  // ---- rendering -----------------------------------------------------------------------------------------------------

  const setClasses = (el: Element, names: string[], on: boolean) => {
    for (const name of names) el.classList.toggle(name, on)
  }

  function makeRow(node: CascaderNode, id: string, role: string): HTMLElement {
    const template = root.querySelector<HTMLTemplateElement>('template[data-part="row-template"]')
    const el = template?.content.firstElementChild?.cloneNode(true) as HTMLElement
    el.id = id
    el.setAttribute('role', role)
    const text = part('label', el)
    if (text) text.textContent = searching() ? labelOf(node) : node.label
    setClasses(el, panelClass(node.disabled ? 'classDisabled' : 'classEnabled'), true)
    if (node.disabled) el.setAttribute('aria-disabled', 'true')
    nodeOf.set(el, node)
    return el
  }

  function paintCheckbox(el: HTMLElement, node: CascaderNode) {
    const state = checkState(tree, paths, node)
    const box = part('checkbox', el)
    if (!box) return state
    box.hidden = false
    setClasses(box, panelClass('classBoxOn'), state !== 'none')
    setClasses(box, panelClass('classBoxOff'), state === 'none')
    const check = part('check', box)
    const mixed = part('mixed', box)
    check?.toggleAttribute('hidden', state !== 'checked')
    mixed?.toggleAttribute('hidden', state !== 'some')
    return state
  }

  function renderPanel() {
    if (!panel) return
    nodeOf.clear()
    const columnsEl = part('columns', panel)!
    const resultsEl = part('results', panel)!
    const empty = part('empty', panel)!
    const first = chosen()[0]
    const firstPath = !multiple && first ? pathOf(first) : []
    if (searching()) {
      panel.setAttribute('role', 'listbox')
      columnsEl.hidden = true
      columnsEl.replaceChildren()
      resultsEl.hidden = results.length === 0
      empty.hidden = results.length > 0
      resultsEl.className = ''
      setClasses(resultsEl, panelClass('classResults'), true)
      resultsEl.replaceChildren(
        ...results.map((node, i) => {
          const el = makeRow(node, `${panel!.id}-s-${i}`, 'option')
          const state = multiple ? checkState(tree, paths, node) : 'none'
          el.setAttribute('aria-selected', multiple ? String(state === 'checked') : String(first === node))
          setClasses(el, panelClass('classActive'), i === searchIndex && !node.disabled)
          return el
        }),
      )
      return
    }
    panel.setAttribute('role', 'tree')
    resultsEl.hidden = true
    resultsEl.replaceChildren()
    empty.hidden = tree.length > 0
    columnsEl.hidden = tree.length === 0
    const cols = columns()
    columnsEl.replaceChildren(
      ...cols.map((list, depth) => {
        const column = document.createElement('div')
        column.setAttribute('role', 'group')
        column.dataset.column = String(depth)
        setClasses(column, panelClass('classColumn'), true)
        for (const [i, node] of list.entries()) {
          const el = makeRow(node, `${panel!.id}-${depth}-${i}`, 'treeitem')
          el.setAttribute('aria-level', String(depth + 1))
          const onPath = focusPath[depth] === node.value
          if (node.children.length) {
            el.setAttribute('aria-expanded', onPath && cols[depth + 1] ? 'true' : 'false')
            const chevron = part('chevron', el)
            if (chevron) chevron.hidden = false
          }
          if (multiple) {
            const state = paintCheckbox(el, node)
            el.setAttribute('aria-checked', state === 'checked' ? 'true' : state === 'some' ? 'mixed' : 'false')
          } else {
            const on = firstPath[depth] === node
            el.setAttribute('aria-selected', String(on))
            setClasses(el, panelClass('classChosen'), on)
          }
          setClasses(el, panelClass('classActive'), onPath)
          column.append(el)
        }
        return column
      }),
    )
  }

  /** The aria state of the field, the chosen text, the tags and the posted inputs. */
  function syncField() {
    const nodes = chosen()
    const has = nodes.length > 0
    root.toggleAttribute('data-has-value', has)
    const value = part('value')
    if (value) {
      value.textContent = !multiple && nodes[0] ? labelOf(nodes[0]) : ''
      value.hidden = multiple || !has || query !== ''
    }
    const placeholder = part('placeholder')
    if (placeholder) placeholder.hidden = has || query !== '' || !placeholder.textContent?.trim()
    if (multiple) {
      const list = part('tag-list')
      const proto = root.querySelector<HTMLTemplateElement>('template[data-part="tag-template"]')?.content.firstElementChild
      if (list && proto) {
        list.replaceChildren(
          ...nodes.map((node, i) => {
            const tag = proto.cloneNode(true) as HTMLElement
            tag.dataset.index = String(i)
            const label = part('tag-label', tag)
            if (label) label.textContent = labelOf(node)
            return tag
          }),
        )
      }
    }
    if (options.name && !disabled) {
      const box = part('inputs')
      const make = (name: string, value: unknown) => {
        const hidden = document.createElement('input')
        hidden.type = 'hidden'
        hidden.name = name
        hidden.value = String(value)
        return hidden
      }
      const fields: HTMLInputElement[] = []
      if (multiple) paths.forEach((path, i) => path.forEach((value) => fields.push(make(`${options.name}[${i}][]`, value))))
      else if (paths[0]) paths[0].forEach((value) => fields.push(make(`${options.name}[]`, value)))
      else fields.push(make(options.name, ''))
      box?.replaceChildren(...fields)
    }
  }

  function syncActive() {
    if (!input) return
    let id: string | null = null
    if (isOpen && panel) {
      if (searching()) id = results.length ? `${panel.id}-s-${searchIndex}` : null
      else {
        const depth = focusPath.length - 1
        const at = (columns()[depth] ?? []).findIndex((n) => n.value === focusPath[depth])
        id = at >= 0 ? `${panel.id}-${depth}-${at}` : null
      }
    }
    if (id) input.setAttribute('aria-activedescendant', id)
    else input.removeAttribute('aria-activedescendant')
    if (id) document.getElementById(id)?.scrollIntoView?.({ block: 'nearest' })
  }

  function paint() {
    renderPanel()
    syncField()
    syncActive()
  }

  // ---- open, close, search ---------------------------------------------------------------------------------------------

  const onOutside = (event: Event) => {
    if (!root.contains(event.target as Node)) setOpen(false)
  }

  function setOpen(next: boolean) {
    if (next === isOpen || !panel || (next && disabled)) return
    isOpen = next
    panel.hidden = !next
    root.toggleAttribute('data-open', next)
    input?.setAttribute('aria-expanded', String(next))
    dispatch('dropdownvisiblechange', next)
    if (next) {
      const first = enabled(tree)[0]
      const chosenNode = !multiple ? chosen()[0] : undefined
      focusPath = chosenNode ? pathOf(chosenNode).map((n) => n.value) : first ? [first.value] : []
      searchIndex = 0
      document.addEventListener('pointerdown', onOutside, true)
      panel.style.minWidth = `${root.getBoundingClientRect().width}px`
      stopAnchor = anchorTo(root, panel, { placement: 'bottom-start', offset: 4 })
    } else {
      document.removeEventListener('pointerdown', onOutside, true)
      stopAnchor?.()
      stopAnchor = null
      delete panel.dataset.placement
      setQuery('', false)
    }
    paint()
  }

  // While an input method composes, the text filters the list, but the page is asked only at a pause: it is not finished. This is the text before.
  const composition = createComposition()
  let untold: string | null = null
  function setQuery(text: string, notify: boolean, holds = false) {
    const before = untold
    if (!notify) {
      untold = null
      composition.forget()
    }
    if (text === query && !(notify && before !== null && !holds)) return
    untold = notify && holds ? (before ?? query) : null
    if (untold !== null && text !== untold) composition.paused(() => setQuery(text, true))
    else composition.forget()
    query = text
    searchIndex = 0
    if (input && input.value !== text) input.value = text
    const filter = text.trim()
    results = searchable && filter ? searchNodes(tree, text, undefined, changeOnSelect) : []
    if (notify && !holds && text !== '' && text !== before) dispatch('search', text)
    if (isOpen) paint()
  }

  // ---- choosing --------------------------------------------------------------------------------------------------------

  function commit(next: unknown[][]) {
    paths = next
    const labels = next.map((p) => pathOf(findNode(tree, p)!).map((n) => n.label))
    dispatch('change', multiple ? { value: next, labels } : { value: next[0] ?? null, labels: labels[0] ?? [] })
    paint()
  }

  function choose(node: CascaderNode) {
    if (node.disabled || disabled) return
    if (multiple) return commit(toggleChecked(tree, paths, node))
    const chain = pathOf(node)
    focusPath = chain.map((n) => n.value)
    if (node.children.length && !changeOnSelect) return paint()
    commit([focusPath])
    if (!node.children.length) {
      setOpen(false)
      input?.focus()
    }
  }

  /** A click or Enter on a row: a branch opens, a leaf chooses (a branch too with changeOnSelect). */
  function activate(node: CascaderNode) {
    if (node.disabled) return
    if (searching()) {
      choose(node)
      if (!multiple) setQuery('', false)
      return
    }
    if (multiple) {
      if (node.children.length) {
        focusPath = pathOf(node).map((n) => n.value)
        paint()
      } else choose(node)
    } else choose(node)
  }

  /** `index` counts the tags. A path whose options are not loaded has no tag, so the path is found by its node. */
  const remove = (index: number) => {
    const node = chosen()[index]
    if (node) commit(paths.filter((p) => findNode(tree, p) !== node))
  }
  function clear() {
    commit([])
    setQuery('', false)
    setOpen(false)
  }

  // ---- keyboard --------------------------------------------------------------------------------------------------------

  function sibling(step: number | 'first' | 'last') {
    const depth = Math.max(0, focusPath.length - 1)
    const live = enabled(columns()[depth] ?? tree)
    if (!live.length) return
    const at = live.findIndex((n) => n.value === focusPath[depth])
    const target = step === 'first' ? live[0] : step === 'last' ? live[live.length - 1] : live[Math.min(live.length - 1, Math.max(0, at + step))]
    if (target) focusPath = [...focusPath.slice(0, depth), target.value]
    paint()
  }

  function onKeydown(event: KeyboardEvent) {
    if (disabled || isImeKey(event)) return
    const key = event.key
    if (key === 'Backspace' && multiple && query === '' && paths.length) return remove(chosen().length - 1)
    if ((key === 'Backspace' || key === 'Delete') && !multiple && options.allowClear !== false && query === '' && chosen().length) return clear()
    if (!isOpen) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || (key === ' ' && !searchable)) {
        event.preventDefault()
        setOpen(true)
      }
      return
    }
    if (key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
    } else if (key === 'Tab') setOpen(false)
    else if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      const step = key === 'ArrowDown' ? 1 : -1
      if (searching()) {
        searchIndex = Math.min(results.length - 1, Math.max(0, searchIndex + step))
        paint()
      } else sibling(step)
    } else if (key === 'Home' || key === 'End') {
      if (searchable) return // the text field keeps them
      event.preventDefault()
      sibling(key === 'Home' ? 'first' : 'last')
    } else if (key === 'ArrowRight' && !searching() && (!searchable || query === '')) {
      const node = highlight()
      const child = node ? enabled(node.children)[0] : undefined
      if (node && child) {
        event.preventDefault()
        focusPath = [...pathOf(node).map((n) => n.value), child.value]
        paint()
      }
    } else if (key === 'ArrowLeft' && !searching() && (!searchable || query === '')) {
      if (focusPath.length > 1) {
        event.preventDefault()
        focusPath = focusPath.slice(0, -1)
        paint()
      }
    } else if (key === 'Enter' || (key === ' ' && !searchable)) {
      event.preventDefault()
      const node = highlight()
      // With `multiple` Enter checks a branch too; ArrowRight opens it.
      if (node) (multiple ? choose : activate)(node)
    }
  }

  return {
    init(this: Magics) {
      root = this.$el
      const first = paths
      const stopReset = onFormReset(root, () => {
        paths = first
        paint()
      })
      input = part<HTMLInputElement>('input')
      panel = root.querySelector<HTMLElement>('[role="tree"], [role="listbox"]')

      // Alpine takes over: the native select leaves (it would post a second value and repeat the page's attributes), the field shows.
      part('native')?.remove()
      const field = part('field')
      if (field) field.hidden = false

      const onMouseDown = (event: MouseEvent) => {
        if (disabled) return
        const target = event.target as HTMLElement
        if (target.closest('[data-part="tag-remove"], [data-part="clear"]')) return event.preventDefault()
        if (!target.closest('[data-part="field"]')) return
        if (target !== input) event.preventDefault()
        input?.focus()
        if (isOpen && !searchable) setOpen(false)
        else setOpen(true)
      }
      const onClick = (event: MouseEvent) => {
        if (disabled) return
        const target = event.target as HTMLElement
        const tag = target.closest<HTMLElement>('[data-part="tag-remove"]')
        if (tag) return remove(Number(tag.closest<HTMLElement>('[data-part="tag"]')?.dataset.index ?? -1))
        if (target.closest('[data-part="clear"]')) return clear()
        const row = target.closest<HTMLElement>('[role="treeitem"], [role="option"]')
        const node = row ? nodeOf.get(row) : undefined
        if (!node) return
        if (target.closest('[data-part="checkbox"]')) choose(node)
        else activate(node)
      }
      const onInput = (event: Event) => {
        if (!searchable || !input) return
        setOpen(true)
        setQuery(input.value, true, composition.holds(event))
        syncField()
      }
      const onCompositionEnd = (event: Event) => {
        composition.end()
        if (untold !== null) onInput(event)
      }
      const keepFocus = (event: Event) => event.preventDefault()
      const onBlur = () => setOpen(false)

      root.addEventListener('mousedown', onMouseDown)
      root.addEventListener('click', onClick)
      input?.addEventListener('input', onInput)
      input?.addEventListener('compositionstart', composition.start)
      input?.addEventListener('compositionend', onCompositionEnd)
      input?.addEventListener('keydown', onKeydown)
      input?.addEventListener('blur', onBlur)
      panel?.addEventListener('mousedown', keepFocus)
      stop = () => {
        stopReset()
        root.removeEventListener('mousedown', onMouseDown)
        root.removeEventListener('click', onClick)
        input?.removeEventListener('input', onInput)
        input?.removeEventListener('compositionstart', composition.start)
        input?.removeEventListener('compositionend', onCompositionEnd)
        input?.removeEventListener('keydown', onKeydown)
        input?.removeEventListener('blur', onBlur)
        panel?.removeEventListener('mousedown', keepFocus)
      }
      paint()
    },

    destroy() {
      composition.forget()
      document.removeEventListener('pointerdown', onOutside, true)
      stopAnchor?.()
      stop?.()
    },
  }
}
