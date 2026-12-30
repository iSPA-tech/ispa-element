/**
 * Tree logic for the cascader, without any DOM: options read through `fieldNames`, a path of values found in the tree,
 * a search over the labels along a path, and the checked set of a multiple cascader (a full branch is reported as
 * its parent).
 */

export type CascaderFieldNames = { label?: string; value?: string; children?: string }

export type CascaderNode = {
  value: unknown
  label: string
  disabled: boolean
  /** The option as the page wrote it, for `change`'s `selectedOptions`. */
  raw: unknown
  children: CascaderNode[]
  parent: CascaderNode | null
}

/** Nodes for `options`. A node is disabled when its option is, or when any option above it is. */
export function buildNodes(options: unknown[], names: CascaderFieldNames = {}, parent: CascaderNode | null = null): CascaderNode[] {
  const { label = 'label', value = 'value', children = 'children' } = names
  return (options ?? []).map((raw) => {
    const option = raw as Record<string, unknown>
    const node: CascaderNode = { value: option[value], label: String(option[label] ?? ''), disabled: option.disabled === true || parent?.disabled === true, raw, children: [], parent }
    const kids = option[children]
    if (Array.isArray(kids)) node.children = buildNodes(kids, names, node)
    return node
  })
}

/** The chain from the root to `node`. */
export function pathOf(node: CascaderNode): CascaderNode[] {
  const chain: CascaderNode[] = []
  for (let n: CascaderNode | null = node; n; n = n.parent) chain.unshift(n)
  return chain
}

/** A string that tells two value paths apart, and `1` from `'1'`. */
export const pathKey = (values: unknown[]): string => values.map((v) => `${typeof v}:${String(v)}`).join('\u001f')

/** The node that a path of values leads to, or null. */
export function findNode(nodes: CascaderNode[], values: unknown[]): CascaderNode | null {
  let level = nodes
  let found: CascaderNode | null = null
  for (const value of values ?? []) {
    found = level.find((n) => n.value === value) ?? null
    if (!found) return null
    level = found.children
  }
  return found
}

const leavesOf = (node: CascaderNode): CascaderNode[] => (node.children.length ? node.children.flatMap(leavesOf) : [node])

// One form for the letters with marks, which can be written in two ways.
const lower = (text: string) => text.normalize('NFC').toLocaleLowerCase()

/**
 * Nodes whose path matches `query` (a label along the path contains it, ignoring case): the leaves, or every node with
 * `includeBranches`. `filter(query, path)` replaces the default test.
 */
export function searchNodes(nodes: CascaderNode[], query: string, filter?: (query: string, path: CascaderNode[]) => boolean, includeBranches = false, limit = 200): CascaderNode[] {
  const needle = lower(query.trim())
  const out: CascaderNode[] = []
  const walk = (list: CascaderNode[]) => {
    for (const node of list) {
      if (out.length >= limit) return
      const path = pathOf(node)
      if (!node.children.length || includeBranches) {
        const hit = filter ? filter(query, path) : path.some((p) => lower(p.label).includes(needle))
        if (hit) out.push(node)
      }
      walk(node.children)
    }
  }
  if (needle || filter) walk(nodes)
  return out
}

const checkedLeaves = (nodes: CascaderNode[], value: unknown[][]): Set<CascaderNode> => {
  const set = new Set<CascaderNode>()
  for (const path of value ?? []) {
    const node = findNode(nodes, path)
    if (node) for (const leaf of leavesOf(node)) set.add(leaf)
  }
  return set
}

/**
 * `checked` when every enabled leaf under `node` is in `value`, `some` when part of them is, else `none`. A path in
 * `value` stands for every leaf under it.
 */
export function checkState(nodes: CascaderNode[], value: unknown[][], node: CascaderNode): 'checked' | 'some' | 'none' {
  const set = checkedLeaves(nodes, value)
  const enabled = leavesOf(node).filter((leaf) => !leaf.disabled)
  const count = enabled.filter((leaf) => set.has(leaf)).length
  return enabled.length && count === enabled.length ? 'checked' : count ? 'some' : 'none'
}

/**
 * Check or uncheck `node` and everything under it (disabled leaves keep their state). Returns the new value paths. A path
 * that is not in the tree (its options are not loaded yet) stays, first in the list.
 */
export function toggleChecked(nodes: CascaderNode[], value: unknown[][], node: CascaderNode): unknown[][] {
  const set = checkedLeaves(nodes, value)
  const enabled = leavesOf(node).filter((leaf) => !leaf.disabled)
  const all = enabled.length > 0 && enabled.every((leaf) => set.has(leaf))
  for (const leaf of enabled) {
    if (all) set.delete(leaf)
    else set.add(leaf)
  }
  const out: unknown[][] = (value ?? []).filter((path) => !findNode(nodes, path))
  const collect = (list: CascaderNode[]) => {
    for (const n of list) {
      const leaves = leavesOf(n)
      if (leaves.every((leaf) => set.has(leaf))) out.push(pathOf(n).map((p) => p.value))
      else if (leaves.some((leaf) => set.has(leaf))) collect(n.children)
    }
  }
  collect(nodes)
  return out
}
