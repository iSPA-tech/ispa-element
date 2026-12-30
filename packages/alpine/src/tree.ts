import { buildTree, checkInfo, flattenTree, toggleCheck, treeNavigate, type TreeFieldNames, type TreeKey, type TreeNode, type TreeParents, unloadedKeys } from '@ispa-tech/element-core'
import { firstOf, onFormReset } from './form-reset.ts'
import { uiString } from './strings.ts'
import type { Magics } from './types.ts'

export type TreeOptions = {
  /** Children load from here when a node opens: GET `<loadUrl>?key=<node key>`, a JSON list of child nodes. */
  loadUrl?: string
  /** The names of the key, title and children in the loaded nodes. Default: `key`, `title`, `children`. */
  fieldNames?: TreeFieldNames
  /** The parent of each checked key whose node loads later: with it, such a key goes when the parent is unchecked. */
  parentKeys?: TreeParents
}

type Data = { key: string; title: string; isLeaf: boolean; disabled: boolean; children: Data[] }

/**
 * `x-data="ispaTree({ loadUrl, fieldNames })"` on the `[role="tree"]` of `<x-ispa::tree>`, whose nodes are nested
 * `[role="treeitem"]` elements (own `[data-part="row"]`, then a `[role="group"]` of children). Mirrors `i-tree`:
 * one tab stop, the WAI-ARIA treeview keys (core `treeNavigate`), Enter selects, Space checks in a checkable tree
 * (selects otherwise), checking cascades (core `toggleCheck`) and the hidden `name[]` inputs follow the checks.
 * An `input[data-part="unloaded"]` in the root posts a checked key whose node is not loaded yet, and `data-unplaced` on the root counts those of which
 * `parentKeys` does not say where they stand.
 * With `loadUrl` a node without children loads them once when it first opens. `select`, `check` and `expand`
 * events carry the new key list in `detail`.
 */
export function ispaTree(options: TreeOptions = {}) {
  // DOM nodes and the model live in plain variables: Alpine makes component state reactive and a proxied node breaks
  // native calls.
  let root: HTMLElement | null = null
  let tree: TreeNode[] = []
  const byKey = new Map<string, TreeNode>()
  let expanded = new Set<TreeKey>()
  let selected: TreeKey[] = []
  let checked: TreeKey[] = []
  let stopReset = () => {}
  let checkable = false
  let focusKey: TreeKey | null = null
  const loading = new Set<TreeKey>()
  const loaded = new Set<TreeKey>()
  let stop: (() => void) | null = null
  const names = { key: 'key', title: 'title', children: 'children', ...(options.fieldNames ?? {}) }

  const own = (el: Element, role: string) => Array.from(el.children).find((child) => child.getAttribute('role') === role) as HTMLElement | undefined
  const rowOf = (el: Element) => Array.from(el.children).find((child) => (child as HTMLElement).dataset.part === 'row') as HTMLElement | undefined
  const itemsOf = (container: Element) => Array.from(container.children).filter((child): child is HTMLElement => child.getAttribute('role') === 'treeitem')
  const allItems = () => Array.from(root?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? [])
  const itemOf = (key: TreeKey) => allItems().find((el) => el.dataset.key === String(key))

  const read = (container: Element): Data[] =>
    itemsOf(container).map((el) => ({
      key: el.dataset.key ?? '',
      title: rowOf(el)?.querySelector('[data-part="title"]')?.textContent ?? '',
      // A node that can open carries `aria-expanded`; a leaf does not.
      isLeaf: !el.hasAttribute('aria-expanded'),
      disabled: el.getAttribute('aria-disabled') === 'true',
      children: read(own(el, 'group') ?? document.createElement('div')),
    }))
  const rebuild = () => {
    tree = buildTree(root ? read(root) : [])
    byKey.clear()
    const index = (list: TreeNode[]) => list.forEach((node) => (byKey.set(String(node.key), node), index(node.children)))
    index(tree)
  }
  const find = (key: TreeKey): TreeNode | undefined => byKey.get(String(key))
  const canExpand = (node: TreeNode) => node.children.length > 0 || !node.isLeaf
  const rows = () => flattenTree(tree, expanded)
  const emit = (name: string, detail: TreeKey[]) => root?.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }))

  /** The one tab stop: the focused row, else the first selected visible row, else the first row. */
  function tabKey(): TreeKey | undefined {
    const visible = rows().map((r) => r.node.key)
    if (focusKey !== null && visible.includes(focusKey)) return focusKey
    return selected.find((k) => visible.includes(k)) ?? visible[0]
  }

  /** The keys that were checked on the server and whose nodes load later. Each has a hidden input of its own, until its node posts it. */
  const unloaded = () => Array.from(root?.querySelectorAll<HTMLInputElement>(':scope > input[data-part="unloaded"]') ?? [])

  /** Write the state to the markup. */
  function sync() {
    if (!root) return
    for (const input of unloaded()) {
      if (find(input.value)) input.remove()
      // It stays in the page for a reset of the form, and says that it was cleared when Alpine starts again.
      input.disabled = !checked.includes(input.value)
      input.toggleAttribute('data-cleared', input.disabled)
    }
    const info = checkInfo(tree, checked, options.parentKeys)
    const unplaced = checkable ? [...unloadedKeys(tree, checked, options.parentKeys).values()].filter((node) => !node).length : 0
    if (unplaced) root.dataset.unplaced = String(unplaced)
    else delete root.dataset.unplaced
    const tab = tabKey()
    for (const el of allItems()) {
      const key = el.dataset.key ?? ''
      const node = find(key)
      if (!node) continue
      const open = expanded.has(node.key)
      const busy = loading.has(node.key)
      if (canExpand(node)) el.setAttribute('aria-expanded', String(open))
      const group = own(el, 'group')
      if (group) group.hidden = !open
      el.setAttribute('aria-selected', String(selected.includes(node.key)))
      if (checkable) el.setAttribute('aria-checked', info.checked.has(node.key) ? 'true' : info.half.has(node.key) ? 'mixed' : 'false')
      if (busy) el.setAttribute('aria-busy', 'true')
      else el.removeAttribute('aria-busy')
      el.setAttribute('tabindex', node.key === tab ? '0' : '-1')
      const row = rowOf(el)
      if (!row) continue
      const input = row.querySelector<HTMLInputElement>('input[type="hidden"]')
      if (input) input.disabled = !info.checked.has(node.key)
      const spinner = row.querySelector<HTMLElement>('[data-part="loading"]')
      const arrow = row.querySelector<HTMLElement>('[data-part="arrow"]')
      // The `hidden` attribute, not the property: the spinner and the arrow are SVG elements, which have no `hidden` property.
      spinner?.toggleAttribute('hidden', !busy)
      arrow?.toggleAttribute('hidden', busy)
      const switcher = row.querySelector<HTMLElement>('[data-part="switcher"]')
      if (switcher && canExpand(node)) {
        const label = open ? switcher.dataset.labelCollapse : switcher.dataset.labelExpand
        if (label) switcher.title = label
      }
    }
  }

  function setExpanded(next: Set<TreeKey>) {
    expanded = next
    sync()
    emit('expand', [...next])
  }
  const close = (node: TreeNode) => setExpanded(new Set([...expanded].filter((k) => k !== node.key)))

  /** Copy the template once per loaded node, under `parent`, nested to any depth. */
  function insert(parent: HTMLElement, list: unknown[], level: number) {
    const template = root?.querySelector<HTMLTemplateElement>('template[data-part="node"]')
    const source = template?.content.firstElementChild
    const group = own(parent, 'group')
    if (!source || !group) return
    list.forEach((raw, index) => {
      const data = raw as Record<string, unknown>
      const el = source.cloneNode(true) as HTMLElement
      const key = String(data[names.key] ?? '')
      el.dataset.key = key
      el.setAttribute('aria-level', String(level))
      el.setAttribute('aria-posinset', String(index + 1))
      el.setAttribute('aria-setsize', String(list.length))
      const row = rowOf(el)
      if (row) {
        const title = row.querySelector('[data-part="title"]')
        if (title) title.textContent = String(data[names.title] ?? '')
        const input = row.querySelector<HTMLInputElement>('input[type="hidden"]')
        if (input) input.value = key
        // Indent: the template has one step; level 2 keeps it and each level below adds one.
        const steps = Array.from(row.querySelectorAll('[data-part="indent"]'))
        const first = steps[0]
        for (let n = steps.length; n < level - 1 && first; n++) first.after(first.cloneNode(true))
        if (data.disabled === true) {
          el.setAttribute('aria-disabled', 'true')
          row.classList.remove('cursor-pointer')
          row.classList.add('cursor-not-allowed', 'text-ink-faint')
          row.querySelector('[data-part="title"]')?.classList.remove('hover:bg-surface-hover')
        }
      }
      const kids = data[names.children]
      const leaf = data.isLeaf === true
      if (leaf && !(Array.isArray(kids) && kids.length)) {
        el.removeAttribute('aria-expanded')
        own(el, 'group')?.remove()
        row?.querySelector('[data-part="arrow"]')?.remove()
        row?.querySelector<HTMLElement>('[data-part="switcher"]')?.setAttribute('data-leaf', 'true')
      } else if (Array.isArray(kids) && kids.length) {
        group.append(el)
        insert(el, kids, level + 1)
        return
      }
      group.append(el)
    })
  }

  async function load(node: TreeNode) {
    const el = itemOf(node.key)
    const url = options.loadUrl
    if (!el || !url) return
    const error = rowOf(el)?.querySelector<HTMLElement>('[data-part="error"]')
    if (error) {
      error.hidden = true
      error.textContent = ''
    }
    loading.add(node.key)
    sync()
    try {
      const response = await fetch(`${url}${url.includes('?') ? '&' : '?'}key=${encodeURIComponent(String(node.key))}`, { headers: { Accept: 'application/json' } })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const list = await response.json()
      if (!Array.isArray(list)) throw new Error('Invalid response')
      insert(el, list, Number(el.getAttribute('aria-level') ?? '1') + 1)
      loaded.add(node.key)
      loading.delete(node.key)
      rebuild()
      sync()
    } catch (failure) {
      // A node that could not load closes again, so the next open tries again.
      loading.delete(node.key)
      if (error) {
        // The page shows a plain sentence; the raw error (HTTP 500, a network message) goes to the console only.
        console.warn('[ispa-element] The tree could not load its nodes:', failure)
        error.textContent = uiString('tree.error', 'The items could not be loaded. Try again.')
        error.hidden = false
      }
      close(node)
    }
  }

  function toggle(node: TreeNode) {
    if (!canExpand(node) || loading.has(node.key)) return
    if (expanded.has(node.key)) return close(node)
    setExpanded(new Set([...expanded, node.key]))
    if (options.loadUrl && !node.children.length && !loaded.has(node.key)) void load(node)
  }

  function select(node: TreeNode) {
    if (node.disabled) return
    selected = selected.includes(node.key) ? [] : [node.key]
    sync()
    emit('select', selected)
  }

  function check(node: TreeNode) {
    if (node.disabled) return
    checked = toggleCheck(tree, checked, node, options.parentKeys)
    sync()
    emit('check', checked)
  }

  function moveFocus(key: TreeKey) {
    focusKey = key
    sync()
    itemOf(key)?.focus()
  }

  const nodeAt = (target: EventTarget | null) => {
    const el = (target as HTMLElement | null)?.closest<HTMLElement>('[role="treeitem"]')
    return el ? find(el.dataset.key ?? '') : undefined
  }

  return {
    init(this: Magics) {
      const el = this.$el
      root = el
      checkable = !!el.querySelector('[role="treeitem"][aria-checked]')
      rebuild()
      expanded = new Set(allItems().filter((i) => i.getAttribute('aria-expanded') === 'true').map((i) => i.dataset.key ?? ''))
      selected = allItems().filter((i) => i.getAttribute('aria-selected') === 'true').map((i) => i.dataset.key ?? '')
      // They wait for this script. Those without scripts have others, which some parsers put on the page too.
      unloaded().forEach((input) => (input.disabled = input.hasAttribute('data-cleared')))
      el.querySelectorAll(':scope > noscript').forEach((copy) => copy.remove())
      checked = [...unloaded().filter((input) => !input.disabled).map((input) => input.value), ...allItems().filter((i) => i.getAttribute('aria-checked') === 'true').map((i) => i.dataset.key ?? '')]

      const first = firstOf(el, checked)
      stopReset = onFormReset(el, () => {
        checked = first
        sync()
      })

      const onClick = (event: Event) => {
        const target = event.target as HTMLElement
        const row = target.closest('[data-part="row"]')
        const node = nodeAt(target)
        if (!row || !node || !el.contains(row)) return
        if (target.closest('[data-part="switcher"]')) return toggle(node)
        if (target.closest('[data-part="checkbox"]')) return check(node)
        select(node)
      }
      const onKeydown = (event: KeyboardEvent) => {
        // Keys typed in a control inside a node are that control's.
        if (event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement).getAttribute('role') !== 'treeitem') return
        const node = nodeAt(event.target)
        if (!node) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          if (event.key === ' ' && checkable) check(node)
          else select(node)
          return
        }
        const move = treeNavigate(rows(), node.key, event.key, expanded, canExpand)
        if (!move) return
        event.preventDefault()
        if (move.focus !== undefined) moveFocus(move.focus)
        else if (move.expand !== undefined) toggle(node)
        else if (move.collapse !== undefined) close(node)
      }
      const onFocusin = (event: Event) => {
        const node = nodeAt(event.target)
        if (!node || focusKey === node.key) return
        focusKey = node.key
        sync()
      }
      el.addEventListener('click', onClick)
      el.addEventListener('keydown', onKeydown)
      el.addEventListener('focusin', onFocusin)
      stop = () => {
        el.removeEventListener('click', onClick)
        el.removeEventListener('keydown', onKeydown)
        el.removeEventListener('focusin', onFocusin)
      }
      sync()
    },

    destroy() {
      stopReset()
      stop?.()
      stop = null
      root = null
    },
  }
}
