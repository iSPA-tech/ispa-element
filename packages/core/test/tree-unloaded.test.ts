import { describe, expect, it } from 'vitest'
import { buildTree, checkInfo, toggleCheck, unloadedKeys } from '../src/tree.ts'

// Rights: `books` was never opened, `pages` is loaded.
const roots = () => buildTree([{ key: 'books' }, { key: 'pages', children: [{ key: 'p1' }, { key: 'p2' }] }])
const PARENTS = { b1: 'books', shelf: 'books', s1: 'shelf' }

describe('tree: checked keys whose node is not loaded', () => {
  it('without a parent for them they stay when their real parent is cleared, and can be told apart', () => {
    const [books] = roots()
    expect(toggleCheck(roots(), ['books', 'b1'], books!)).toEqual(['b1'])
    expect([...unloadedKeys(roots(), ['books', 'b1'])]).toEqual([['b1', null]])
  })

  it('with their parents, clearing the parent takes them away, at any depth, and nothing else', () => {
    const tree = roots()
    expect(toggleCheck(tree, ['books', 'b1', 's1', 'other', 'p1'], tree[0]!, PARENTS)).toEqual(['other', 'p1'])
    expect(toggleCheck(tree, ['books', 'b1', 'p1', 'p2'], tree[1]!, PARENTS)).toEqual(['b1', 'books'])
  })

  it('a parent that is not loaded is half checked while a key under it is, and a click checks it, a second one clears it', () => {
    const tree = roots()
    const info = checkInfo(tree, ['s1'], PARENTS)
    expect([[...info.checked], [...info.half]]).toEqual([[], ['books']])
    const on = toggleCheck(tree, ['s1'], tree[0]!, PARENTS)
    expect(on).toEqual(['s1', 'books'])
    expect([...checkInfo(tree, on, PARENTS).half]).toEqual([])
    expect(toggleCheck(tree, on, tree[0]!, PARENTS)).toEqual([])
  })

  it('half checked goes up to the ancestors, and a loaded ancestor clears what is under its unloaded nodes', () => {
    const tree = buildTree([{ key: 'root', children: [{ key: 'books' }, { key: 'x' }] }])
    expect([...checkInfo(tree, ['b1'], PARENTS).half].sort()).toEqual(['books', 'root'])
    expect(toggleCheck(tree, ['b1', 'root', 'books', 'x'], tree[0]!, PARENTS)).toEqual([])
  })

  it('a key under a disabled node stays, as the node does', () => {
    const tree = buildTree([{ key: 'root', children: [{ key: 'books', disabled: true }, { key: 'x' }] }])
    expect(toggleCheck(tree, ['b1', 'x'], tree[0]!, PARENTS)).toEqual(['b1'])
    // No node to reach: nothing changes.
    const locked = buildTree([{ key: 'root', children: [{ key: 'x', disabled: true }] }])
    expect(toggleCheck(locked, ['b1', 'x', 'root'], locked[0]!, { b1: 'root' })).toEqual(['b1', 'root', 'x'])
  })

  it('a key that the page filtered out of a loaded parent goes with that parent', () => {
    const tree = buildTree([{ key: 'books', children: [{ key: 'b2' }] }])
    expect([...checkInfo(tree, ['b1'], PARENTS).half]).toEqual(['books'])
    expect(toggleCheck(tree, ['b1', 'b2', 'books'], tree[0]!, PARENTS)).toEqual([])
  })

  it('the tree itself says where a loaded node stands: a node that moved does not follow an old map', () => {
    const tree = buildTree([{ key: 'books' }, { key: 'pages', children: [{ key: 'shelf' }] }])
    expect(unloadedKeys(tree, ['s1'], PARENTS).get('s1')!.parent!.key).toBe('pages')
    expect(toggleCheck(tree, ['books', 's1'], tree[0]!, PARENTS)).toEqual(['s1'])
  })

  it('numbers match the string keys of an object, and a chain that ends or goes in a circle has no place', () => {
    const tree = buildTree([{ key: 1 }])
    expect(toggleCheck(tree, [1, 12], tree[0]!, { 12: 1 })).toEqual([])
    const places = unloadedKeys(tree, ['a', 'c', 'constructor'], { a: 'b', b: 'a', c: null })
    expect([...places.values()]).toEqual([null, null, null])
  })
})
