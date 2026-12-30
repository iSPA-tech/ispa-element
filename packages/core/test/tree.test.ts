import { describe, expect, it } from 'vitest'
import { allExpandableKeys, buildTree, checkInfo, flattenTree, toggleCheck, treeNavigate } from '../src/index.ts'

const DATA = [
  { key: 'a', title: 'A', children: [{ key: 'a1', title: 'A1' }, { key: 'a2', title: 'A2', children: [{ key: 'a21', title: 'A21' }] }] },
  { key: 'b', title: 'B' },
  { key: 'c', title: 'C', isLeaf: false },
]
const tree = () => buildTree(DATA)

describe('tree', () => {
  it('buildTree reads field names and links parents and levels', () => {
    const roots = buildTree([{ uuid: 'x', name: 'X', kids: [{ uuid: 'y', name: 'Y' }] }], { key: 'uuid', title: 'name', children: 'kids' })
    expect(roots[0]!.key).toBe('x')
    expect(roots[0]!.title).toBe('X')
    expect(roots[0]!.children[0]!.parent).toBe(roots[0])
    expect(roots[0]!.children[0]!.level).toBe(1)
    expect(roots[0]!.raw).toEqual({ uuid: 'x', name: 'X', kids: [{ uuid: 'y', name: 'Y' }] })
  })

  it('flattenTree lists the visible rows with level, size and position', () => {
    const rows = flattenTree(tree(), new Set(['a']))
    expect(rows.map((r) => r.node.key)).toEqual(['a', 'a1', 'a2', 'b', 'c'])
    expect(rows.map((r) => [r.level, r.posInSet, r.setSize])).toEqual([[0, 1, 3], [1, 1, 2], [1, 2, 2], [0, 2, 3], [0, 3, 3]])
    expect(flattenTree(tree(), new Set()).map((r) => r.node.key)).toEqual(['a', 'b', 'c'])
  })

  it('allExpandableKeys lists the nodes with children', () => {
    expect(allExpandableKeys(tree())).toEqual(['a', 'a2'])
  })

  it('toggleCheck cascades down and a parent is checked when all its children are', () => {
    const roots = tree()
    const a1 = roots[0]!.children[0]!
    let keys = toggleCheck(roots, [], a1)
    expect(keys).toEqual(['a1'])
    keys = toggleCheck(roots, keys, roots[0]!.children[1]!)
    expect(keys).toEqual(['a', 'a1', 'a2', 'a21'])
    keys = toggleCheck(roots, keys, a1)
    expect(keys).toEqual(['a2', 'a21'])
    // Checking a parent checks every child under it; unchecking it clears them.
    expect(toggleCheck(roots, [], roots[0]!)).toEqual(['a', 'a1', 'a2', 'a21'])
    expect(toggleCheck(roots, ['a', 'a1', 'a2', 'a21'], roots[0]!)).toEqual([])
  })

  it('toggleCheck keeps the keys of nodes that are not loaded yet, first in the list', () => {
    const roots = tree()
    // The children of `c` come with `loadData`: a saved choice under it is not lost with a click elsewhere.
    expect(toggleCheck(roots, ['b', 'c1', 'c2'], roots[0]!.children[0]!)).toEqual(['c1', 'c2', 'a1', 'b'])
    expect(toggleCheck(roots, ['c1', 'a1'], roots[0]!.children[0]!)).toEqual(['c1'])
  })

  it('a click on a parent leaves its disabled nodes as they are, and still turns on and off', () => {
    const roots = buildTree([{ key: 'a', children: [{ key: 'a1', disabled: true, children: [{ key: 'a11' }] }, { key: 'a2' }] }])
    const a = roots[0]!
    expect(toggleCheck(roots, [], a)).toEqual(['a2'])
    expect(toggleCheck(roots, ['a2'], a)).toEqual([])
    // A disabled node that is checked stays checked.
    expect(toggleCheck(roots, ['a1', 'a11'], a)).toEqual(['a', 'a1', 'a11', 'a2'])
    expect(toggleCheck(roots, ['a', 'a1', 'a11', 'a2'], a)).toEqual(['a1', 'a11'])
    // Nothing to reach: nothing changes.
    const locked = buildTree([{ key: 'a', children: [{ key: 'a1', disabled: true }] }])
    expect(toggleCheck(locked, [], locked[0]!)).toEqual([])
  })

  it('checkInfo tells checked and half checked, and a parent key stands for its children', () => {
    const roots = tree()
    const info = checkInfo(roots, ['a1'])
    expect([...info.checked]).toEqual(['a1'])
    expect([...info.half]).toEqual(['a'])
    const full = checkInfo(roots, ['a2'])
    expect([...full.checked].sort()).toEqual(['a2', 'a21'])
    expect([...full.half]).toEqual(['a'])
  })

  it('treeNavigate follows the WAI-ARIA treeview keys', () => {
    const roots = tree()
    const open = new Set(['a'])
    const rows = flattenTree(roots, open)
    const nav = (from: string, key: string, expanded = open) => treeNavigate(rows, from, key, expanded, (n) => n.children.length > 0 || n.raw !== null && (n.raw as { isLeaf?: boolean }).isLeaf === false)
    expect(nav('a', 'ArrowDown')).toEqual({ focus: 'a1' })
    expect(nav('b', 'ArrowUp')).toEqual({ focus: 'a2' })
    expect(nav('c', 'ArrowDown')).toBeNull() // no wrap
    expect(nav('a', 'ArrowUp')).toBeNull()
    expect(nav('a', 'ArrowRight')).toEqual({ focus: 'a1' }) // open: first child
    expect(nav('a2', 'ArrowRight')).toEqual({ expand: 'a2' }) // closed parent: open
    expect(nav('b', 'ArrowRight')).toBeNull() // a leaf does nothing
    expect(nav('a', 'ArrowLeft')).toEqual({ collapse: 'a' }) // open parent: close
    expect(nav('a1', 'ArrowLeft')).toEqual({ focus: 'a' }) // leaf: to the parent
    expect(nav('b', 'ArrowLeft')).toBeNull()
    expect(nav('b', 'Home')).toEqual({ focus: 'a' })
    expect(nav('a', 'End')).toEqual({ focus: 'c' })
    expect(nav('c', 'ArrowRight')).toEqual({ expand: 'c' }) // a node that can load children is a parent
    expect(nav('a', 'x')).toBeNull()
  })
})
