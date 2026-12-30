import { bemClasses, buildTree, checkInfo, flattenTree, onRestored, toggleCheck, treeNavigate, treeNodeFlags, treeNodeRecipe, type TreeKey, type TreeNode } from '@ispa-tech/element-core'
import { announce, draw, escapeText, IspaElement, textOf } from './base.ts'

type Raw = { key: string; item: HTMLLIElement; box: HTMLInputElement | null }
const LINE = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"'

/**
 * `<ispa-tree class="ispa-tree" aria-label="…">` around a nested `<ul>`: draws it as a tree that opens and closes, with one tab stop and the
 * arrow keys. The list stays in the page, hidden, and holds the state:
 *
 *     <li data-key="docs" data-open>Documents <ul>…</ul></li>
 *
 * `data-open`, `data-selected` and `data-disabled` on an item say how it is, and the tag keeps the first two up to date. With an
 * `<input type="checkbox">` in the items the tree has boxes: a press on a parent goes to its children, the native boxes are written and
 * one of them sends its `input` and `change` events, so a form sends them as usual. An item with `data-lazy` and no list can be opened:
 * it sends `ispa:load`; the page adds the `<ul>` to `event.detail.item` and calls `refresh()`.
 * Events: `ispa:select`, `ispa:toggle`, `ispa:load`, all with `{ key, item }`. Attributes: `block` (rows as wide as the tree), `lines`.
 */
export class IspaTree extends IspaElement {
  #paint: (() => void) | null = null

  /** Read the list again: the focus stays where it is. */
  override refresh(): void {
    if (this.#paint) this.#paint()
    else super.refresh()
  }

  protected start(): (() => void) | undefined {
    const list = this.querySelector<HTMLUListElement>(':scope > ul')
    if (!list) return
    const drawn = new Map<TreeKey, HTMLElement>()
    let roots: TreeNode[] = []
    let rows: ReturnType<typeof flattenTree> = []
    let nodes = new Map<TreeKey, TreeNode>()
    let focused: TreeKey | null = null
    const raw = (node: TreeNode) => node.raw as Raw
    const open = () => new Set([...nodes.values()].filter((node) => raw(node).item.hasAttribute('data-open')).map((node) => node.key))
    const checked = () => [...nodes.values()].filter((node) => raw(node).box?.checked).map((node) => node.key)
    const canExpand = (node: TreeNode) => node.children.length > 0 || raw(node).item.hasAttribute('data-lazy')
    const tell = (name: string, node: TreeNode) => this.dispatchEvent(new CustomEvent(`ispa:${name}`, { bubbles: true, cancelable: true, detail: { key: node.key, item: raw(node).item } }))

    const readList = (ul: Element, path: string): object[] =>
      Array.from(ul.querySelectorAll<HTMLLIElement>(':scope > li'), (item, i) => {
        const sub = item.querySelector(':scope > ul')
        const box = [...item.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].find((input) => input.closest('li') === item) ?? null
        const key = item.dataset.key ?? (box?.hasAttribute('value') ? box.value : `${path}${i}`)
        return { key, item, box, children: sub ? readList(sub, `${key}-`) : [], disabled: item.hasAttribute('data-disabled') || !!box?.disabled }
      })
    /** What the item says, without its box and its list. */
    const title = (item: Element) => {
      const copy = item.cloneNode(true) as Element
      copy.querySelectorAll('ul, input[type="checkbox"]').forEach((el) => el.remove())
      const label = copy.querySelector('label')
      copy.querySelectorAll('a, button').forEach((el) => el.setAttribute('tabindex', '-1'))
      return (label && copy.children.length === 1 ? label : copy).innerHTML.trim()
    }

    const paint = () => {
      roots = buildTree(readList(list, ''))
      nodes = new Map()
      const walk = (level: TreeNode[]) => level.forEach((node) => (nodes.set(node.key, node), walk(node.children)))
      walk(roots)
      // An item that was loading has its list now, or could not get one and closes again.
      for (const node of nodes.values()) {
        const { item } = raw(node)
        if (node.children.length) item.removeAttribute('data-lazy')
        else if (item.hasAttribute('data-lazy') && !item.hasAttribute('aria-busy')) item.removeAttribute('data-open')
      }
      const expanded = open()
      const checks = checkInfo(roots, checked())
      const checkable = [...nodes.values()].some((node) => raw(node).box)
      rows = flattenTree(roots, expanded)
      const stop = rows.find(({ node }) => node.key === focused) ?? rows.find(({ node }) => raw(node).item.hasAttribute('data-selected')) ?? rows[0]
      for (const node of nodes.values()) {
        const { box } = raw(node)
        if (!box) continue
        box.checked = checks.checked.has(node.key)
        box.indeterminate = checks.half.has(node.key)
      }
      const shown = rows.map(({ node, level, setSize, posInSet }) => {
        const { item } = raw(node)
        const state = checks.checked.has(node.key) ? 'true' : checks.half.has(node.key) ? 'mixed' : 'false'
        const [selected, opened, loading, parent] = [item.hasAttribute('data-selected'), expanded.has(node.key), item.hasAttribute('aria-busy'), canExpand(node)]
        const { root, parts } = bemClasses(treeNodeRecipe, treeNodeFlags({ block: this.hasAttribute('block'), selected, disabled: node.disabled, lines: this.hasAttribute('lines'), ticked: state !== 'false', open: opened }))
        const row: HTMLElement = drawn.get(node.key) ?? draw('<div role="treeitem"></div>')
        drawn.set(node.key, row)
        row.className = root
        row.tabIndex = node === stop?.node ? 0 : -1
        row.dataset.key = String(node.key)
        const states: Record<string, string | false> = {
          'aria-level': String(level + 1), 'aria-setsize': String(setSize), 'aria-posinset': String(posInSet), 'aria-selected': String(selected),
          'aria-expanded': parent && String(opened), 'aria-checked': checkable && state, 'aria-busy': loading && 'true', 'aria-disabled': node.disabled && 'true',
        }
        for (const [name, value] of Object.entries(states)) value === false ? row.removeAttribute(name) : row.setAttribute(name, value)
        const icon = loading
          ? `<svg class="${parts.loading}" viewBox="0 0 20 20" ${LINE} stroke-width="2.5" role="img" aria-label="${escapeText(textOf(this, 'ispa.tree.loading', 'Loading'))}"><path d="M10 2.5a7.5 7.5 0 1 0 7.5 7.5"/></svg>`
          : parent ? `<svg class="${parts.chevron}" viewBox="0 0 20 20" ${LINE} stroke-width="2" aria-hidden="true"><path d="M8 5l5 5-5 5"/></svg>` : ''
        const mark = state === 'false' ? '' : `<svg class="${parts.mark}" viewBox="0 0 20 20" ${LINE} stroke-width="2.5" aria-hidden="true"><path d="${state === 'true' ? 'M4 10.5l4 4 8-9' : 'M5 10h10'}"/></svg>`
        row.innerHTML =
          `<span class="${parts.indent}" aria-hidden="true"></span>`.repeat(level) +
          `<span class="${parts.switcher}" data-part="switcher">${icon}</span>${checkable ? `<span class="${parts.checkbox}" data-part="checkbox">${mark}</span>` : ''}<span class="${parts.title}">${title(item)}</span>`
        return row
      })
      // A row that stays is not moved, so it keeps the focus.
      for (const [key, row] of drawn) if (!shown.includes(row)) (row.remove(), drawn.delete(key))
      shown.forEach((row, i) => {
        const before = i ? shown[i - 1]! : list
        if (before.nextElementSibling !== row) before.after(row)
      })
    }

    const toggle = (node: TreeNode) => {
      const { item } = raw(node)
      if (!canExpand(node) || item.hasAttribute('aria-busy')) return
      const opens = item.toggleAttribute('data-open')
      const loads = opens && !node.children.length
      if (loads) item.setAttribute('aria-busy', 'true')
      paint()
      tell('toggle', node)
      if (loads) tell('load', node)
    }
    const select = (node: TreeNode) => {
      if (node.disabled) return
      const { item } = raw(node)
      const on = !item.hasAttribute('data-selected')
      for (const other of nodes.values()) raw(other).item.removeAttribute('data-selected')
      item.toggleAttribute('data-selected', on)
      paint()
      tell('select', node)
    }
    const check = (node: TreeNode) => {
      const { box } = raw(node)
      if (node.disabled || !box) return
      const next = new Set(toggleCheck(roots, checked(), node))
      for (const other of nodes.values()) if (raw(other).box) raw(other).box!.checked = next.has(other.key)
      paint()
      announce(box)
    }

    const nodeAt = (target: EventTarget | null) => nodes.get((target as Element).closest<HTMLElement>('[role="treeitem"]')?.dataset.key ?? '')
    const onClick = (event: MouseEvent) => {
      const node = nodeAt(event.target)
      if (!node) return
      const part = (event.target as Element).closest<HTMLElement>('[data-part]')?.dataset.part
      if (part === 'switcher') toggle(node)
      else if (part === 'checkbox') check(node)
      else select(node)
    }
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement
      // Keys typed in a control inside a title are that control's.
      const node = el.getAttribute('role') === 'treeitem' ? nodeAt(el) : undefined
      if (!node || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        const link = el.querySelector<HTMLElement>('a[href]')
        if (event.key === ' ' && raw(node).box) check(node)
        else if (link) link.click()
        else select(node)
        return
      }
      const move = treeNavigate(rows, node.key, event.key, open(), canExpand)
      if (!move) return
      event.preventDefault()
      if (move.focus !== undefined) drawn.get(move.focus)?.focus()
      else toggle(node)
    }
    const onFocus = (event: FocusEvent) => {
      const node = nodeAt(event.target)
      if (!node) return
      focused = node.key
      for (const [key, row] of drawn) row.tabIndex = key === focused ? 0 : -1
    }

    const role = this.getAttribute('role')
    this.setAttribute('role', 'tree')
    list.hidden = true
    this.addEventListener('click', onClick)
    this.addEventListener('keydown', onKey)
    this.addEventListener('focusin', onFocus)
    this.#paint = () => {
      for (const { item } of [...nodes.values()].map(raw)) item.removeAttribute('aria-busy')
      paint()
    }
    paint()
    // The form puts its boxes back after the event.
    const onReset = (event: Event) => event.target === this.closest('form') && setTimeout(() => this.#paint && paint())
    document.addEventListener('reset', onReset)
    const stopRestored = onRestored(this, paint)
    return () => {
      stopRestored()
      document.removeEventListener('reset', onReset)
      this.removeEventListener('click', onClick)
      this.removeEventListener('keydown', onKey)
      this.removeEventListener('focusin', onFocus)
      for (const row of drawn.values()) row.remove()
      list.hidden = false
      if (role === null) this.removeAttribute('role')
      this.#paint = null
    }
  }
}
