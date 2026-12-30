/**
 * Tree logic without any DOM: nodes read through `fieldNames`, the rows that are visible for a set of expanded keys,
 * the checked and half checked keys of a checkable tree, and the keys of the WAI-ARIA treeview pattern.
 */

export type TreeFieldNames = { title?: string; key?: string; children?: string }
export type TreeKey = string | number

export type TreeNode = {
  key: TreeKey
  title: unknown
  /** The data node as the page wrote it. */
  raw: unknown
  children: TreeNode[]
  parent: TreeNode | null
  level: number
  /** The page said `isLeaf: true`: the node has no children and never loads any. */
  isLeaf: boolean
  disabled: boolean
}

export type TreeRow = { node: TreeNode; level: number; posInSet: number; setSize: number }

export function buildTree(data: unknown[], names: TreeFieldNames = {}, parent: TreeNode | null = null): TreeNode[] {
  const { title = 'title', key = 'key', children = 'children' } = names
  return (data ?? []).map((raw) => {
    const item = raw as Record<string, unknown>
    const node: TreeNode = {
      key: item[key] as TreeKey,
      title: item[title],
      raw,
      children: [],
      parent,
      level: parent ? parent.level + 1 : 0,
      isLeaf: item.isLeaf === true,
      disabled: item.disabled === true,
    }
    const kids = item[children]
    if (Array.isArray(kids)) node.children = buildTree(kids, names, node)
    return node
  })
}

/** The rows that show: a node's children follow it when its key is in `expanded`. */
export function flattenTree(roots: TreeNode[], expanded: ReadonlySet<TreeKey>): TreeRow[] {
  const rows: TreeRow[] = []
  const walk = (list: TreeNode[]) => {
    list.forEach((node, i) => {
      rows.push({ node, level: node.level, posInSet: i + 1, setSize: list.length })
      if (node.children.length && expanded.has(node.key)) walk(node.children)
    })
  }
  walk(roots)
  return rows
}

/** Keys of every node that has children. */
export function allExpandableKeys(roots: TreeNode[]): TreeKey[] {
  const keys: TreeKey[] = []
  const walk = (list: TreeNode[]) => {
    for (const n of list) {
      if (n.children.length) {
        keys.push(n.key)
        walk(n.children)
      }
    }
  }
  walk(roots)
  return keys
}

/** The nodes with no children that a click on `node` reaches: a disabled node, and everything under it, keeps its state. */
const reachableLeaves = (node: TreeNode): TreeNode[] =>
  node.children.length ? node.children.filter((c) => !c.disabled).flatMap(reachableLeaves) : [node]

/**
 * Checked and half checked keys for the keys the page holds. A parent key stands for everything under it, and a
 * parent is checked when all its children are (`checkStrictly` off).
 */
export function checkInfo(roots: TreeNode[], keys: readonly TreeKey[]): { checked: Set<TreeKey>; half: Set<TreeKey> } {
  const given = new Set(keys)
  const checked = new Set<TreeKey>()
  const half = new Set<TreeKey>()
  const mark = (list: TreeNode[], inherited: boolean) => {
    for (const n of list) {
      const on = inherited || given.has(n.key)
      if (on) checked.add(n.key)
      mark(n.children, on)
    }
  }
  mark(roots, false)
  // Bottom up: a parent is checked when all its children are, half when only some are.
  const settle = (n: TreeNode): void => {
    if (!n.children.length) return
    n.children.forEach(settle)
    if (n.children.every((c) => checked.has(c.key))) checked.add(n.key)
    else if (n.children.some((c) => checked.has(c.key) || half.has(c.key))) half.add(n.key)
  }
  roots.forEach(settle)
  for (const k of checked) half.delete(k)
  return { checked, half }
}

/**
 * The checked keys after `node` is checked or unchecked, in tree order. A parent passes the click to everything under it except disabled
 * nodes, which keep their state, and follows its children: it is checked when all of them are. A click checks as long as one node it
 * reaches is unchecked, so a parent with a disabled child still turns on and off. A key that is not in the tree (its node is not loaded yet)
 * stays, first in the list.
 */
export function toggleCheck(roots: TreeNode[], keys: readonly TreeKey[], node: TreeNode): TreeKey[] {
  const { checked } = checkInfo(roots, keys)
  const leaves = reachableLeaves(node)
  const turnOn = leaves.some((n) => !checked.has(n.key))
  for (const n of leaves) {
    if (turnOn) checked.add(n.key)
    else checked.delete(n.key)
  }
  // Parents follow their children, the deepest first.
  const settle = (n: TreeNode) => {
    if (!n.children.length) return
    n.children.forEach(settle)
    if (n.children.every((c) => checked.has(c.key))) checked.add(n.key)
    else checked.delete(n.key)
  }
  roots.forEach(settle)
  const known = new Set<TreeKey>()
  const out: TreeKey[] = []
  const walk = (list: TreeNode[]) => {
    for (const n of list) {
      known.add(n.key)
      if (checked.has(n.key)) out.push(n.key)
      walk(n.children)
    }
  }
  walk(roots)
  return [...keys.filter((key) => !known.has(key)), ...out]
}

/**
 * What a key does on the focused row of a treeview: move the focus, open a node or close it. Null when the key does
 * nothing there. `canExpand` says whether a node is a parent (it has children, or it can load them).
 */
export function treeNavigate(
  rows: TreeRow[],
  from: TreeKey,
  key: string,
  expanded: ReadonlySet<TreeKey>,
  canExpand: (node: TreeNode) => boolean,
): { focus?: TreeKey; expand?: TreeKey; collapse?: TreeKey } | null {
  const at = rows.findIndex((r) => r.node.key === from)
  if (at < 0) return null
  const node = rows[at]!.node
  const open = canExpand(node) && expanded.has(node.key)
  switch (key) {
    case 'ArrowDown': return at < rows.length - 1 ? { focus: rows[at + 1]!.node.key } : null
    case 'ArrowUp': return at > 0 ? { focus: rows[at - 1]!.node.key } : null
    case 'Home': return at > 0 ? { focus: rows[0]!.node.key } : null
    case 'End': return at < rows.length - 1 ? { focus: rows[rows.length - 1]!.node.key } : null
    case 'ArrowRight':
      if (!canExpand(node)) return null
      return open ? (node.children.length ? { focus: node.children[0]!.key } : null) : { expand: node.key }
    case 'ArrowLeft':
      if (open) return { collapse: node.key }
      return node.parent ? { focus: node.parent.key } : null
    default: return null
  }
}
