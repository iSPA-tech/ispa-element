import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IspaProvider, ITree, type ITreeNodeInfo, type ITreeProps } from '../src'

const DATA = [
  { key: 'a', title: 'Alpha', children: [{ key: 'a1', title: 'Alpha one' }, { key: 'a2', title: 'Alpha two', children: [{ key: 'a21', title: 'Alpha two one' }] }, { key: 'a3', title: 'Locked', disabled: true }] },
  { key: 'b', title: 'Beta' },
  { key: 'c', title: 'Gamma', isLeaf: false },
]

afterEach(cleanup)

const draw = (props: ITreeProps = {}) => render(<StrictMode><ITree treeData={DATA} {...props} /></StrictMode>)
const item = (key: string) => document.querySelector<HTMLElement>(`[role="treeitem"][data-key="${key}"]`)!
const part = (key: string, name: string) => item(key).querySelector<HTMLElement>(`[data-part="${name}"]`)!
const keys = () => [...document.querySelectorAll<HTMLElement>('[role="treeitem"]')].map((e) => e.dataset.key)
const click = async (el: Element) => void (await act(async () => void fireEvent.click(el)))
/** The event goes to the focused element; false when its default was prevented. */
const press = async (key: string, init: KeyboardEventInit = {}) => {
  let allowed = true
  await act(async () => void (allowed = fireEvent.keyDown(document.activeElement!, { key, ...init })))
  return allowed
}
const focus = (key: string) => act(() => item(key).focus())

describe('ITree', () => {
  it('is a tree of closed nodes with level, size and position', () => {
    draw({ 'aria-label': 'Files', className: 'mine' })
    const tree = document.querySelector('[role="tree"]')!
    expect(tree.getAttribute('aria-label')).toBe('Files')
    expect(tree.className).toBe('ispa-tree mine')
    expect(keys()).toEqual(['a', 'b', 'c'])
    expect([item('a').getAttribute('aria-level'), item('a').getAttribute('aria-setsize'), item('a').getAttribute('aria-posinset')]).toEqual(['1', '3', '1'])
    expect(item('a').getAttribute('aria-expanded')).toBe('false')
    expect(item('b').getAttribute('aria-expanded')).toBeNull()
    expect(item('c').getAttribute('aria-expanded')).toBe('false')
    expect(item('a').className).toBe('ispa-tree-node ispa-tree-node--inline ispa-tree-node--enabled ispa-tree-node--hoverable ispa-tree-node--unticked')
  })

  it('opens and closes by the switcher, with one onExpand each', async () => {
    const onExpand = vi.fn()
    const onSelect = vi.fn()
    draw({ onExpand, onSelect })
    await click(part('a', 'switcher'))
    expect(keys()).toEqual(['a', 'a1', 'a2', 'a3', 'b', 'c'])
    expect(item('a1').getAttribute('aria-level')).toBe('2')
    expect(onExpand).toHaveBeenCalledTimes(1)
    expect(onExpand.mock.calls[0]).toMatchObject([['a'], { expanded: true, node: { key: 'a', expanded: true } }])
    await click(part('a', 'switcher'))
    expect(keys()).toEqual(['a', 'b', 'c'])
    expect(onExpand).toHaveBeenCalledTimes(2)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('follows the WAI-ARIA keys with one tab stop', async () => {
    const onSelect = vi.fn()
    draw({ onSelect })
    const stops = () => [...document.querySelectorAll<HTMLElement>('[tabindex="0"]')].map((e) => e.dataset.key)
    expect(stops()).toEqual(['a'])
    focus('a')
    await press('ArrowDown')
    expect(document.activeElement).toBe(item('b'))
    expect(stops()).toEqual(['b'])
    await press('ArrowUp')
    await press('ArrowRight')
    expect(item('a').getAttribute('aria-expanded')).toBe('true')
    await press('ArrowRight')
    expect(document.activeElement).toBe(item('a1'))
    await press('ArrowDown')
    await press('ArrowRight')
    await press('ArrowRight')
    expect(document.activeElement).toBe(item('a21'))
    await press('ArrowLeft')
    expect(document.activeElement).toBe(item('a2'))
    await press('ArrowLeft')
    expect(item('a2').getAttribute('aria-expanded')).toBe('false')
    await press('End')
    expect(document.activeElement).toBe(item('c'))
    await press('Home')
    await press('ArrowLeft')
    expect(keys()).toEqual(['a', 'b', 'c'])
    await press('ArrowDown')
    expect(await press('ArrowDown', { ctrlKey: true })).toBe(true)
    await press('Enter')
    expect(onSelect.mock.lastCall![0]).toEqual(['b'])
    await press(' ')
    expect(onSelect.mock.lastCall![0]).toEqual([])
    expect(onSelect).toHaveBeenCalledTimes(2)
  })

  it('selects and clears, and not a disabled node', async () => {
    const onSelect = vi.fn()
    draw({ onSelect, defaultExpandAll: true })
    await click(item('a3'))
    expect(item('a3').getAttribute('aria-disabled')).toBe('true')
    expect(onSelect).not.toHaveBeenCalled()
    await click(item('b'))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect.mock.calls[0]).toMatchObject([['b'], { selected: true, node: { key: 'b', selected: true, dataRef: DATA[1] }, selectedNodes: [{ key: 'b' }] }])
    expect(item('b').getAttribute('aria-selected')).toBe('true')
    await click(item('b'))
    expect(item('b').getAttribute('aria-selected')).toBe('false')
  })

  it('leaves controlled keys to the page', async () => {
    const onSelect = vi.fn()
    const onExpand = vi.fn()
    draw({ selectedKeys: ['b'], expandedKeys: ['a'], onSelect, onExpand })
    await click(item('a1'))
    await click(part('a', 'switcher'))
    expect(onSelect.mock.calls[0]![0]).toEqual(['a1'])
    expect(onExpand.mock.calls[0]![0]).toEqual([])
    expect(item('b').getAttribute('aria-selected')).toBe('true')
    expect(keys()).toContain('a1')
  })

  it('cascades checks with a half state, and Space checks', async () => {
    const onCheck = vi.fn()
    const onSelect = vi.fn()
    draw({ checkable: true, defaultExpandAll: true, onCheck, onSelect })
    await click(part('a1', 'checkbox'))
    expect(item('a').getAttribute('aria-checked')).toBe('mixed')
    expect(onCheck).toHaveBeenCalledTimes(1)
    await click(part('a2', 'checkbox'))
    expect(onCheck.mock.lastCall![0]).toEqual(['a1', 'a2', 'a21'])
    focus('a')
    await press(' ')
    expect(onCheck.mock.lastCall![0]).toEqual([])
    await press(' ')
    expect(onCheck.mock.lastCall![1]).toMatchObject({ checked: false, node: { key: 'a' } })
    expect(item('a').getAttribute('aria-checked')).toBe('mixed')
    await click(part('a3', 'checkbox'))
    expect(onCheck).toHaveBeenCalledTimes(4)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('loads once, with the loading state on the node', async () => {
    let release = () => {}
    const calls = vi.fn()
    function Page() {
      const [data, setData] = useState<unknown[]>([{ uuid: 'p', name: 'Province' }])
      const load = (node: ITreeNodeInfo) => {
        calls(node)
        return new Promise<void>((resolve) => {
          release = () => {
            setData([{ uuid: 'p', name: 'Province', children: [{ uuid: 'p1', name: 'District', isLeaf: true }] }])
            resolve()
          }
        })
      }
      return (
        <IspaProvider t={(key) => key}>
          <ITree treeData={data} fieldNames={{ key: 'uuid', title: 'name' }} loadData={load} renderTitle={(node) => <b>{node.name}</b>} />
        </IspaProvider>
      )
    }
    render(<StrictMode><Page /></StrictMode>)
    await click(part('p', 'switcher'))
    expect(item('p').getAttribute('aria-busy')).toBe('true')
    expect(part('p', 'loading').getAttribute('aria-label')).toBe('ispa.tree.loading')
    await click(part('p', 'switcher'))
    expect(item('p').getAttribute('aria-expanded')).toBe('true')
    await act(async () => release())
    expect(item('p').getAttribute('aria-busy')).toBeNull()
    expect(keys()).toEqual(['p', 'p1'])
    await click(part('p', 'switcher'))
    await click(part('p', 'switcher'))
    expect(calls).toHaveBeenCalledTimes(1)
    expect(calls.mock.calls[0]![0]).toMatchObject({ key: 'p', expanded: true, loading: true })
  })

  it('closes a node that failed to load, and loads it again on the next open', async () => {
    const loadData = vi.fn(() => Promise.reject(new Error('no')))
    const onExpand = vi.fn()
    draw({ treeData: [{ key: 'p', title: 'Province' }], loadData, onExpand })
    await click(part('p', 'switcher'))
    expect(item('p').getAttribute('aria-expanded')).toBe('false')
    expect(item('p').getAttribute('aria-busy')).toBeNull()
    expect(onExpand.mock.calls.map(([k, info]) => [k, info.expanded])).toEqual([[['p'], true], [[], false]])
    await click(part('p', 'switcher'))
    expect(loadData).toHaveBeenCalledTimes(2)
  })

  it('loads again after a refresh took the children away', async () => {
    const bare = [{ key: 'p', title: 'Province' }]
    const full = () => [{ key: 'p', title: 'Province', children: [{ key: 'q', title: 'City' }] }]
    let set: (data: unknown[]) => void = () => {}
    const loadData = vi.fn(async () => set(full()))
    function Page() {
      const [data, setData] = useState<unknown[]>(bare)
      set = setData
      return <ITree treeData={data} loadData={loadData} />
    }
    render(<Page />)
    await click(part('p', 'switcher'))
    expect(keys()).toEqual(['p', 'q'])
    await click(part('p', 'switcher'))
    await act(async () => set([...bare]))
    await click(part('p', 'switcher'))
    expect(loadData).toHaveBeenCalledTimes(2)
  })

  it('applies defaultExpandAll once to data that arrives later', async () => {
    const { rerender } = draw({ treeData: [], defaultExpandAll: true })
    expect(keys()).toEqual([])
    rerender(<StrictMode><ITree treeData={DATA} defaultExpandAll /></StrictMode>)
    expect(keys()).toEqual(['a', 'a1', 'a2', 'a21', 'a3', 'b', 'c'])
    await click(part('a', 'switcher'))
    rerender(<StrictMode><ITree treeData={[...DATA]} defaultExpandAll /></StrictMode>)
    expect(keys()).toEqual(['a', 'b', 'c'])
  })

  it('leaves the keys of a control in a title to the control', async () => {
    const onSelect = vi.fn()
    draw({ onSelect, renderTitle: (node) => <input id={String(node.key)} /> })
    const field = document.getElementById('a')!
    act(() => field.focus())
    for (const name of [' ', 'Enter', 'ArrowDown']) expect(await press(name)).toBe(true)
    expect(onSelect).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(field)
  })

  it('renders on the server', () => {
    const html = renderToString(<ITree treeData={DATA} defaultExpandAll />)
    expect(html).toContain('data-key="a21"')
  })

  it('says that there is no data, or draws `empty`, and shows the nodes when they arrive', () => {
    const { rerender, container } = render(<ITree treeData={[]} aria-label="Files" className="mine" />)
    const empty = () => container.querySelector<HTMLElement>('[data-part="empty"]')
    expect(empty()!.textContent).toBe('No data')
    expect(empty()!.className).toBe('ispa-tree__empty mine')
    // A tree without nodes is not a tree for a screen reader.
    expect(container.querySelector('[role="tree"]')).toBeNull()
    rerender(<ITree treeData={[]} empty={<b>Nothing here</b>} />)
    expect(empty()!.innerHTML).toBe('<b>Nothing here</b>')
    rerender(<IspaProvider t={(key, fallback) => (key === 'ispa.tree.empty' ? 'Không có dữ liệu' : fallback)}><ITree treeData={[]} /></IspaProvider>)
    expect(empty()!.textContent).toBe('Không có dữ liệu')
    rerender(<ITree treeData={DATA} empty="Nothing" />)
    expect(empty()).toBeNull()
    expect(keys()).toEqual(['a', 'b', 'c'])
  })

  it('parentKeys: a saved key under a node that is not loaded makes it half checked, and goes when it is cleared; the others are told', async () => {
    const nodes = [{ key: 'books', title: 'Books' }, { key: 'pages', title: 'Pages', isLeaf: true }]
    const parents = { write: 'books' }
    const heard = vi.fn()
    function Page() {
      const [checked, setChecked] = useState<Array<string | number>>(['write', 'old'])
      return <ITree treeData={nodes} checkable loadData={() => {}} parentKeys={parents} checkedKeys={checked} onCheck={(next, info) => (heard(next, info.unplacedKeys), setChecked(next))} />
    }
    render(<Page />)
    expect(item('books').getAttribute('aria-checked')).toBe('mixed')
    expect(document.querySelector('[role="tree"]')!.getAttribute('data-unplaced')).toBe('1')
    await click(part('books', 'checkbox'))
    expect(heard).toHaveBeenLastCalledWith(['write', 'old', 'books'], ['old'])
    await click(part('books', 'checkbox'))
    expect(heard).toHaveBeenLastCalledWith(['old'], ['old'])
  })
})
