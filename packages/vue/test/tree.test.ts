import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reactive, ref } from 'vue'
import { ITree, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const DATA = [
  { key: 'a', title: 'Alpha', children: [{ key: 'a1', title: 'Alpha one' }, { key: 'a2', title: 'Alpha two', children: [{ key: 'a21', title: 'Alpha two one' }] }, { key: 'a3', title: 'Locked', disabled: true }] },
  { key: 'b', title: 'Beta' },
  { key: 'c', title: 'Gamma', isLeaf: false },
]

const wrappers: Array<{ unmount(): void }> = []
function mountWith(template: string, state: Record<string, unknown> = {}) {
  const w = mount({ components: { ITree }, setup: () => ({ data: DATA, ...state }), template }, { attachTo: document.body, global: { plugins: [IspaElement] } })
  wrappers.push(w)
  return w
}
type W = ReturnType<typeof mountWith>
const item = (key: string) => document.body.querySelector<HTMLElement>(`[role="treeitem"][data-key="${key}"]`)
const keys = () => [...document.body.querySelectorAll<HTMLElement>('[role="treeitem"]')].map((e) => e.dataset.key)
const press = async (key: string, init: KeyboardEventInit = {}) => {
  ;(document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
  await flushPromises()
}
const click = async (el: Element | null) => {
  el!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flushPromises()
}
const focus = async (key: string) => {
  item(key)!.focus()
  await flushPromises()
}
const emitted = (w: W, name: string) => w.findComponent(ITree).emitted(name) ?? []

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('ITree', () => {
  it('matches its contract', () => expectContract(ITree, 'tree'))

  it('is a tree of closed nodes with level, size and position', () => {
    mountWith('<ITree :tree-data="data" aria-label="Files" />')
    expect(document.body.querySelector('[role="tree"]')!.getAttribute('aria-label')).toBe('Files')
    expect(keys()).toEqual(['a', 'b', 'c'])
    const a = item('a')!
    expect(a.getAttribute('aria-level')).toBe('1')
    expect(a.getAttribute('aria-setsize')).toBe('3')
    expect(a.getAttribute('aria-posinset')).toBe('1')
    expect(a.getAttribute('aria-expanded')).toBe('false')
    expect(item('b')!.getAttribute('aria-expanded')).toBeNull() // a leaf
    expect(item('c')!.getAttribute('aria-expanded')).toBe('false') // isLeaf false: can have children
  })

  it('the switcher opens a node, and the children get the next level', async () => {
    const w = mountWith('<ITree :tree-data="data" />')
    await click(item('a')!.querySelector('[data-part="switcher"]'))
    expect(keys()).toEqual(['a', 'a1', 'a2', 'a3', 'b', 'c'])
    expect(item('a')!.getAttribute('aria-expanded')).toBe('true')
    expect(item('a1')!.getAttribute('aria-level')).toBe('2')
    expect(emitted(w, 'expand')[0]![0]).toEqual(['a'])
    expect((emitted(w, 'expand')[0]![1] as { expanded: boolean }).expanded).toBe(true)
    expect(emitted(w, 'update:expandedKeys')[0]).toEqual([['a']])
    await click(item('a')!.querySelector('[data-part="switcher"]'))
    expect(keys()).toEqual(['a', 'b', 'c'])
  })

  it('defaultExpandAll opens every parent; expandedKeys controls it', async () => {
    mountWith('<ITree :tree-data="data" default-expand-all />')
    expect(keys()).toEqual(['a', 'a1', 'a2', 'a21', 'a3', 'b', 'c'])
    document.body.innerHTML = ''
    const open = ref<string[]>(['a'])
    mountWith('<ITree :tree-data="data" v-model:expanded-keys="open" />', { open })
    expect(keys()).toEqual(['a', 'a1', 'a2', 'a3', 'b', 'c'])
    await click(item('a2')!.querySelector('[data-part="switcher"]'))
    expect(open.value).toEqual(['a', 'a2'])
    expect(keys()).toContain('a21')
  })

  it('a click selects, a second click clears, and select reports the node', async () => {
    const w = mountWith('<ITree :tree-data="data" />')
    await click(item('b'))
    expect(emitted(w, 'update:selectedKeys')[0]).toEqual([['b']])
    const [selectedKeys, info] = emitted(w, 'select')[0] as [string[], { selected: boolean; node: { key: string; dataRef: unknown }; selectedNodes: unknown[] }]
    expect(selectedKeys).toEqual(['b'])
    expect(info.selected).toBe(true)
    expect(info.node.key).toBe('b')
    expect(info.node.dataRef).toBe(DATA[1])
    expect(info.selectedNodes).toHaveLength(1)
    expect(item('b')!.getAttribute('aria-selected')).toBe('true')
    await click(item('b'))
    expect(emitted(w, 'select')[1]![0]).toEqual([])
    expect(item('b')!.getAttribute('aria-selected')).toBe('false')
  })

  it('selectedKeys controls the selection, and a disabled node cannot be selected', async () => {
    const sel = ref<string[]>(['b'])
    const w = mountWith('<ITree :tree-data="data" v-model:selected-keys="sel" default-expand-all />', { sel })
    expect(item('b')!.getAttribute('aria-selected')).toBe('true')
    await click(item('a3'))
    expect(item('a3')!.getAttribute('aria-disabled')).toBe('true')
    expect(emitted(w, 'select')).toHaveLength(0)
    await click(item('a1'))
    expect(sel.value).toEqual(['a1'])
  })

  it('fieldNames and the title slot with the data node', () => {
    mountWith(
      '<ITree :tree-data="rows" :field-names="{ key: \'uuid\', title: \'name\' }"><template #title="node"><b>{{ node.name }} ({{ node.key }})</b></template></ITree>',
      { rows: [{ uuid: 'x1', name: 'Xavier' }] },
    )
    expect(item('x1')!.textContent).toContain('Xavier (x1)')
  })

  it('has one tab stop that follows the focus', async () => {
    mountWith('<ITree :tree-data="data" default-expand-all />')
    expect([...document.body.querySelectorAll('[role="treeitem"][tabindex="0"]')].map((e) => (e as HTMLElement).dataset.key)).toEqual(['a'])
    await focus('b')
    expect([...document.body.querySelectorAll('[role="treeitem"][tabindex="0"]')].map((e) => (e as HTMLElement).dataset.key)).toEqual(['b'])
  })

  it('keyboard follows the WAI-ARIA treeview', async () => {
    const w = mountWith('<ITree :tree-data="data" />')
    await focus('a')
    await press('ArrowDown')
    expect(document.activeElement).toBe(item('b'))
    await press('ArrowUp')
    await press('ArrowRight') // opens
    expect(item('a')!.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(item('a'))
    await press('ArrowRight') // on to the first child
    expect(document.activeElement).toBe(item('a1'))
    await press('ArrowDown')
    await press('ArrowRight')
    await press('ArrowRight')
    expect(document.activeElement).toBe(item('a21'))
    await press('ArrowLeft') // to the parent
    expect(document.activeElement).toBe(item('a2'))
    await press('ArrowLeft') // closes it
    expect(item('a2')!.getAttribute('aria-expanded')).toBe('false')
    await press('End')
    expect(document.activeElement).toBe(item('c'))
    await press('Home')
    expect(document.activeElement).toBe(item('a'))
    await press('ArrowLeft') // closes a
    expect(keys()).toEqual(['a', 'b', 'c'])
    await press('ArrowDown')
    await press('Enter')
    expect(emitted(w, 'select')[0]![0]).toEqual(['b'])
    await press(' ') // without checkable, Space selects too
    expect(emitted(w, 'select')[1]![0]).toEqual([])
  })

  it('checkable: a checkbox cascades, a parent is checked when its children are, and Space toggles', async () => {
    const checked = ref<string[]>([])
    const w = mountWith('<ITree :tree-data="data" checkable v-model:checked-keys="checked" default-expand-all />', { checked })
    await click(item('a1')!.querySelector('[data-part="checkbox"]'))
    expect(checked.value).toEqual(['a1'])
    expect(item('a')!.getAttribute('aria-checked')).toBe('mixed')
    await click(item('a2')!.querySelector('[data-part="checkbox"]'))
    expect(checked.value).toEqual(['a1', 'a2', 'a21'])
    await focus('a')
    await press(' ')
    // Every node that is not disabled is checked already: the parent clears them, and checks them again.
    expect(checked.value).toEqual([])
    await press(' ')
    expect(checked.value).toEqual(['a1', 'a2', 'a21'])
    expect(item('a')!.getAttribute('aria-checked')).toBe('mixed')
    await click(item('b')!.querySelector('[data-part="checkbox"]'))
    const [keysArg, info] = emitted(w, 'check').at(-1) as [string[], { checked: boolean; node: { key: string } }]
    expect(keysArg).toEqual(['a1', 'a2', 'a21', 'b'])
    expect(info.checked).toBe(true)
    expect(info.node.key).toBe('b')
    expect(emitted(w, 'select')).toHaveLength(0) // Space checks, it does not select
  })

  it('loadData shows the loading state on the node, loads once and opens it', async () => {
    const data = reactive([{ key: 'p', title: 'Province' }, { key: 'q', title: 'Leaf', isLeaf: true }])
    let release: () => void = () => {}
    const loadData = vi.fn((node: { dataRef: { children?: unknown[] } }) => new Promise<void>((resolve) => {
      release = () => {
        node.dataRef.children = [{ key: 'p1', title: 'District' }]
        resolve()
      }
    }))
    mountWith('<ITree :tree-data="data" :load-data="loadData" />', { data, loadData })
    expect(item('q')!.querySelector('[data-part="switcher"]')!.getAttribute('data-leaf')).toBe('true')
    await click(item('p')!.querySelector('[data-part="switcher"]'))
    expect(loadData).toHaveBeenCalledTimes(1)
    expect(loadData.mock.calls[0]![0]).toMatchObject({ key: 'p', dataRef: data[0] })
    expect(item('p')!.getAttribute('aria-busy')).toBe('true')
    expect(item('p')!.querySelector('[data-part="loading"]')).not.toBeNull()
    release()
    await flushPromises()
    expect(item('p')!.getAttribute('aria-busy')).toBeNull()
    expect(keys()).toEqual(['p', 'p1', 'q'])
    // Closed and opened again: loaded already.
    await click(item('p')!.querySelector('[data-part="switcher"]'))
    await click(item('p')!.querySelector('[data-part="switcher"]'))
    expect(loadData).toHaveBeenCalledTimes(1)
  })

  it('a failed load closes the node again', async () => {
    const loadData = vi.fn(() => Promise.reject(new Error('no')))
    mountWith('<ITree :tree-data="data" :load-data="loadData" />', { data: [{ key: 'p', title: 'Province' }], loadData })
    await click(item('p')!.querySelector('[data-part="switcher"]'))
    expect(item('p')!.getAttribute('aria-expanded')).toBe('false')
    expect(item('p')!.getAttribute('aria-busy')).toBeNull()
  })

  it('showLine and blockNode change the layout, not the data', () => {
    mountWith('<ITree :tree-data="data" show-line block-node default-expand-all />')
    expect(document.body.querySelector('[role="tree"]')!.getAttribute('data-block')).toBe('true')
    expect(item('a1')!.querySelectorAll('[data-part="indent"]').length).toBe(1)
    expect(item('a1')!.querySelector('[data-part="indent"]')!.className).toContain('border-l')
  })

  it('leaves the keys of a field in the title slot to the field', async () => {
    const w = mountWith('<ITree :tree-data="data"><template #title="n"><input :id="n.key"></template></ITree>')
    const field = document.getElementById('a')!
    field.focus()
    for (const name of [' ', 'Enter', 'ArrowDown']) {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })
      field.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
    }
    expect(emitted(w, 'select')).toEqual([])
    expect(document.activeElement).toBe(field)
  })

  it('loads a node again after a refresh took its children away', async () => {
    const data = ref<unknown[]>([{ key: 'p', title: 'Province' }])
    const loadData = vi.fn(async () => {
      data.value = [{ key: 'p', title: 'Province', children: [{ key: 'q', title: 'City' }] }]
    })
    mountWith('<ITree :tree-data="data" :load-data="loadData" />', { data, loadData })
    const flip = () => click(item('p')!.querySelector('[data-part="switcher"]'))
    await flip()
    expect(keys()).toEqual(['p', 'q'])
    await flip()
    data.value = [{ key: 'p', title: 'Province' }]
    await flushPromises()
    await flip()
    expect(loadData).toHaveBeenCalledTimes(2)
  })

  it('says a failed load on the node, and retry loads again', async () => {
    let calls = 0
    const data = reactive([{ key: 'p', title: 'Province', isLeaf: false }]) as Array<Record<string, unknown>>
    const loadData = vi.fn(async () => {
      if (++calls === 1) throw new Error('no')
      data[0]!.children = [{ key: 'p1', title: 'District' }]
    })
    mountWith('<ITree :tree-data="data" :load-data="loadData" />', { data, loadData })
    await click(item('p')!.querySelector('[data-part="switcher"]'))
    expect(item('p')!.querySelector('[data-part="load-error"]')!.textContent).toContain('Could not load')
    await click(item('p')!.querySelector('[data-part="retry"]'))
    expect(loadData).toHaveBeenCalledTimes(2)
    expect(keys()).toEqual(['p', 'p1'])
    expect(item('p')!.querySelector('[data-part="load-error"]')).toBeNull()
  })

  it('says when it is empty, or shows the empty slot', () => {
    mountWith('<ITree :tree-data="[]" />')
    expect(document.body.querySelector('[data-part="empty"]')!.textContent!.trim()).toBe('No data')
    mountWith('<ITree :tree-data="[]"><template #empty><b id="none">None</b></template></ITree>')
    expect(document.getElementById('none')).not.toBeNull()
  })

  it('checks on the title when the tree is checkable and not selectable', async () => {
    const w = mountWith('<ITree :tree-data="data" checkable :selectable="false" />')
    await click(item('b')!.querySelector('[data-part="title"]'))
    expect(item('b')!.getAttribute('aria-checked')).toBe('true')
    expect(item('b')!.hasAttribute('aria-selected')).toBe(false)
    expect(emitted(w, 'select')).toHaveLength(0)
    await focus('b')
    await press('Enter')
    expect(item('b')!.getAttribute('aria-checked')).toBe('false')
  })

  it('parentKeys: a saved key under a node that is not loaded makes it half checked, and goes when it is cleared; the others are told', async () => {
    const nodes = [{ key: 'books', title: 'Books' }, { key: 'pages', title: 'Pages', isLeaf: true }]
    const keysNow = ref<Array<string | number>>(['write', 'old'])
    const w = mountWith('<ITree v-model:checked-keys="keysNow" :tree-data="nodes" :load-data="() => {}" checkable :parent-keys="parents" />', { nodes, keysNow, parents: { write: 'books' } })
    const root = document.querySelector('[role="tree"]')!
    expect(item('books')!.getAttribute('aria-checked')).toBe('mixed')
    expect(root.getAttribute('data-unplaced')).toBe('1')
    const box = () => item('books')!.querySelector('[data-part="checkbox"]')
    await click(box())
    expect(keysNow.value).toEqual(['write', 'old', 'books'])
    await click(box())
    expect(keysNow.value).toEqual(['old'])
    expect((emitted(w, 'check').at(-1) as [unknown, { unplacedKeys: unknown }])[1].unplacedKeys).toEqual(['old'])
  })
})
