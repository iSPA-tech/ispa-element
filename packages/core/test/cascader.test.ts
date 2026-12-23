import { describe, expect, it } from 'vitest'
import { buildNodes, checkState, findNode, pathKey, searchNodes, toggleChecked } from '../src/index.ts'

const OPTIONS = [
  { id: 1, name: 'Hà Nội', children: [{ id: 11, name: 'Ba Đình' }, { id: 12, name: 'Cầu Giấy', disabled: true }] },
  { id: 2, name: 'Đà Nẵng', children: [{ id: 21, name: 'Hải Châu' }, { id: 22, name: 'Sơn Trà' }] },
  { id: 3, name: 'Huế' },
]
const nodes = () => buildNodes(OPTIONS, { label: 'name', value: 'id' })

describe('cascader', () => {
  it('buildNodes reads field names and keeps the raw option', () => {
    const n = nodes()
    expect(n.map((x) => x.label)).toEqual(['Hà Nội', 'Đà Nẵng', 'Huế'])
    expect(n[0]!.children.map((x) => x.value)).toEqual([11, 12])
    expect(n[0]!.children[1]!.disabled).toBe(true)
    expect(n[0]!.children[0]!.parent).toBe(n[0])
    expect(n[0]!.raw).toBe(OPTIONS[0])
    expect(n[2]!.children).toEqual([])
  })

  it('findNode follows a path of values', () => {
    expect(findNode(nodes(), [2, 22])!.label).toBe('Sơn Trà')
    expect(findNode(nodes(), [3])!.label).toBe('Huế')
    expect(findNode(nodes(), [2, 99])).toBeNull()
    expect(findNode(nodes(), [])).toBeNull()
  })

  it('searchNodes matches the labels along a path, ignoring case and accents are kept', () => {
    const found = (q: string, branches = false) => searchNodes(nodes(), q, undefined, branches).map((n) => n.label)
    expect(found('hải')).toEqual(['Hải Châu'])
    expect(found('đà')).toEqual(['Hải Châu', 'Sơn Trà']) // the parent's label matches: its leaves are the results
    expect(found('đà', true)).toEqual(['Đà Nẵng', 'Hải Châu', 'Sơn Trà'])
    expect(found('zzz')).toEqual([])
    expect(searchNodes(nodes(), 'x', (query, path) => path.map((p) => p.label).join('/') === 'Huế' && query === 'x').map((n) => n.label)).toEqual(['Huế'])
  })

  it('toggleChecked collapses a full branch to its parent, skipping disabled leaves', () => {
    const n = nodes()
    // Hà Nội has a disabled leaf: checking it checks Ba Đình only, which is not the whole branch.
    expect(toggleChecked(n, [], findNode(n, [1])!)).toEqual([[1, 11]])
    // Checking both leaves of Đà Nẵng reports the parent.
    let value = toggleChecked(n, [], findNode(n, [2, 21])!)
    expect(value).toEqual([[2, 21]])
    value = toggleChecked(n, value, findNode(n, [2, 22])!)
    expect(value).toEqual([[2]])
    // Unchecking one leaf of a collapsed parent expands the rest.
    value = toggleChecked(n, value, findNode(n, [2, 21])!)
    expect(value).toEqual([[2, 22]])
    // Order follows the tree, whatever the order of the clicks.
    value = toggleChecked(n, toggleChecked(n, [], findNode(n, [3])!), findNode(n, [2])!)
    expect(value).toEqual([[2], [3]])
  })

  it('checkState tells checked, some and none', () => {
    const n = nodes()
    const value = [[2, 21]]
    expect(checkState(n, value, findNode(n, [2, 21])!)).toBe('checked')
    expect(checkState(n, value, findNode(n, [2])!)).toBe('some')
    expect(checkState(n, value, findNode(n, [2, 22])!)).toBe('none')
    expect(checkState(n, [[2]], findNode(n, [2, 22])!)).toBe('checked')
    expect(checkState(n, [[1, 11]], findNode(n, [1])!)).toBe('checked') // the disabled leaf does not count
  })

  it('a disabled branch disables everything under it', () => {
    const n = buildNodes([{ value: 'a', label: 'North', children: [{ value: 'b', label: 'Closed', disabled: true, children: [{ value: 'b1', label: 'Town one' }] }, { value: 'c', label: 'Open town' }] }])
    expect(searchNodes(n, 'town one').map((x) => x.disabled)).toEqual([true])
    expect(toggleChecked(n, [], n[0]!)).toEqual([['a', 'c']])
    expect(checkState(n, [['a', 'c']], n[0]!)).toBe('checked')
  })

  it('toggleChecked keeps a path whose options are not loaded', () => {
    const n = nodes()
    expect(toggleChecked(n, [[9, 91], [3]], findNode(n, [2])!)).toEqual([[9, 91], [2], [3]])
  })

  it('pathKey tells 1 and "1" apart', () => {
    expect(pathKey([1, 2])).not.toBe(pathKey(['1', 2]))
  })
})
