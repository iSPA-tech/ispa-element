import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ispaTree } from '../src/tree.ts'
import { flush, mount } from './alpine.ts'

// The coordinator registers `ispaTree` in the plugin; the test does it itself, before the first mount starts Alpine.
Alpine.data('ispaTree', ispaTree)

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const checkbox = '<span data-part="checkbox"></span>'
const row = (key: string, extra = '', arrow = false, indent = 0) =>
  `<div data-part="row">${'<span data-part="indent"></span>'.repeat(indent)}<input type="hidden" name="paths[]" value="${key}" disabled><span data-part="switcher" data-label-expand="Expand" data-label-collapse="Collapse"><svg data-part="loading" hidden></svg>${arrow ? '<svg data-part="arrow"></svg>' : ''}</span>${extra}<span data-part="title">${key}</span><span role="alert" data-part="error" hidden></span></div>`
const item = (key: string, level: number, body: string, attrs = '') =>
  `<div role="treeitem" data-key="${key}" aria-level="${level}" aria-selected="false" tabindex="-1" ${attrs}>${body}</div>`

/** The server markup of `docs` (open: a, b [closed: b/1], c disabled) and `pics`, as the Blade view writes it. */
const files = (config = '', checkable = false) => {
  const box = checkable ? checkbox : ''
  const attr = (state: string) => (checkable ? `aria-checked="${state}"` : '')
  return `<div role="tree" aria-label="Files" x-data="ispaTree(${config})">
    ${item('docs', 1, row('docs', box, true) + `<div role="group" data-part="group">
      ${item('docs/a', 2, row('docs/a', box), attr('false'))}
      ${item('docs/b', 2, row('docs/b', box, true) + `<div role="group" hidden data-part="group">${item('docs/b/1', 3, row('docs/b/1', box), attr('false'))}</div>`, `aria-expanded="false" ${attr('false')}`)}
      ${item('docs/c', 2, row('docs/c', box), `aria-disabled="true" ${attr('false')}`)}
    </div>`, `aria-expanded="true" tabindex="0" ${attr('false')}`)}
    ${item('pics', 1, row('pics', box), attr('false'))}
  </div>`
}

const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
const byKey = (root: Element, key: string) => root.querySelector<HTMLElement>(`[role="treeitem"][data-key="${key}"]`)!

describe('ispaTree', () => {
  it('leaves the keys of a control inside a node to the control', async () => {
    const host = await mount(files())
    const root = host.firstElementChild as HTMLElement
    const field = document.createElement('input')
    byKey(root, 'docs').querySelector('[data-part="row"]')!.append(field)
    const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    field.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('tree arrows/Right/Left/Home/End follow the treeview pattern', async () => {
    const host = await mount(files())
    const root = host.firstElementChild as HTMLElement
    byKey(root, 'docs').focus()
    await flush()
    press(byKey(root, 'docs'), 'ArrowRight') // open parent: first child
    await flush()
    expect(document.activeElement).toBe(byKey(root, 'docs/a'))
    expect(root.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1)
    expect(byKey(root, 'docs/a').getAttribute('tabindex')).toBe('0')
    press(byKey(root, 'docs/a'), 'ArrowDown')
    await flush()
    expect(document.activeElement).toBe(byKey(root, 'docs/b'))
    press(byKey(root, 'docs/b'), 'ArrowRight') // closed parent: opens
    await flush()
    expect(byKey(root, 'docs/b').getAttribute('aria-expanded')).toBe('true')
    expect(byKey(root, 'docs/b').querySelector<HTMLElement>('[role="group"]')!.hidden).toBe(false)
    press(byKey(root, 'docs/b'), 'ArrowRight') // open parent: first child
    await flush()
    expect(document.activeElement).toBe(byKey(root, 'docs/b/1'))
    press(byKey(root, 'docs/b/1'), 'ArrowLeft') // a child: its parent
    await flush()
    expect(document.activeElement).toBe(byKey(root, 'docs/b'))
    press(byKey(root, 'docs/b'), 'ArrowLeft') // an open parent: closes
    await flush()
    expect(byKey(root, 'docs/b').getAttribute('aria-expanded')).toBe('false')
    expect(byKey(root, 'docs/b').querySelector<HTMLElement>('[role="group"]')!.hidden).toBe(true)
    // Up from the first row and Down from the last do nothing; Home and End jump.
    press(byKey(root, 'docs/b'), 'End')
    await flush()
    expect(document.activeElement).toBe(byKey(root, 'pics'))
    press(byKey(root, 'pics'), 'ArrowDown')
    await flush()
    expect(document.activeElement).toBe(byKey(root, 'pics'))
    press(byKey(root, 'pics'), 'Home')
    await flush()
    expect(document.activeElement).toBe(byKey(root, 'docs'))
    press(byKey(root, 'docs'), 'ArrowUp')
    expect(document.activeElement).toBe(byKey(root, 'docs'))
    // ArrowUp from `pics` lands on the last visible row (c), not inside the closed Archive.
    byKey(root, 'pics').focus()
    press(byKey(root, 'pics'), 'ArrowUp')
    await flush()
    expect(document.activeElement).toBe(byKey(root, 'docs/c'))
    expect(root.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1)
  })

  it('Enter selects, a second Enter clears, a disabled node cannot be selected, and select fires', async () => {
    const host = await mount(files())
    const root = host.firstElementChild as HTMLElement
    const events: unknown[] = []
    root.addEventListener('select', (e) => events.push((e as CustomEvent).detail))
    press(byKey(root, 'docs'), 'Enter')
    await flush()
    expect(byKey(root, 'docs').getAttribute('aria-selected')).toBe('true')
    byKey(root, 'pics').querySelector<HTMLElement>('[data-part="row"]')!.click()
    await flush()
    expect(byKey(root, 'docs').getAttribute('aria-selected')).toBe('false')
    expect(byKey(root, 'pics').getAttribute('aria-selected')).toBe('true')
    press(byKey(root, 'pics'), 'Enter')
    await flush()
    expect(byKey(root, 'pics').getAttribute('aria-selected')).toBe('false')
    byKey(root, 'docs/c').querySelector<HTMLElement>('[data-part="row"]')!.click()
    await flush()
    expect(byKey(root, 'docs/c').getAttribute('aria-selected')).toBe('false')
    expect(events).toEqual([['docs'], ['pics'], []])
  })

  it('the switcher opens and closes a node and announces it with expand', async () => {
    const host = await mount(files())
    const root = host.firstElementChild as HTMLElement
    const events: unknown[] = []
    root.addEventListener('expand', (e) => events.push((e as CustomEvent).detail))
    const switcher = byKey(root, 'docs').querySelector<HTMLElement>('[data-part="switcher"]')!
    switcher.click()
    await flush()
    expect(byKey(root, 'docs').getAttribute('aria-expanded')).toBe('false')
    expect(byKey(root, 'docs').querySelector<HTMLElement>('[role="group"]')!.hidden).toBe(true)
    // The closed node's children are out of the keyboard order.
    byKey(root, 'docs').focus()
    press(byKey(root, 'docs'), 'ArrowDown')
    await flush()
    expect(document.activeElement).toBe(byKey(root, 'pics'))
    expect(events).toEqual([[]])
  })

  it('a parent check cascades to its children and shows mixed; the hidden inputs follow', async () => {
    const host = await mount(files('', true))
    const root = host.firstElementChild as HTMLElement
    const checks: unknown[] = []
    root.addEventListener('check', (e) => checks.push((e as CustomEvent).detail))
    const box = (key: string) => byKey(root, key).querySelector<HTMLElement>('[data-part="checkbox"]')!
    const state = (key: string) => byKey(root, key).getAttribute('aria-checked')
    const posted = () => [...root.querySelectorAll<HTMLInputElement>('input[type="hidden"]:not(:disabled)')].map((i) => i.value)

    box('docs/a').click()
    await flush()
    expect(state('docs/a')).toBe('true')
    expect(state('docs')).toBe('mixed')
    expect(posted()).toEqual(['docs/a'])

    // Space on a checkable tree checks, it does not select.
    press(byKey(root, 'docs/b'), ' ')
    await flush()
    expect(state('docs/b')).toBe('true')
    expect(state('docs/b/1')).toBe('true')
    expect(byKey(root, 'docs/b').getAttribute('aria-selected')).toBe('false')

    // Every node that is not disabled is checked already: the parent clears them, and the next click checks them again.
    box('docs').click()
    await flush()
    expect(['docs', 'docs/a', 'docs/b', 'docs/b/1', 'docs/c', 'pics'].map(state)).toEqual(['false', 'false', 'false', 'false', 'false', 'false'])
    expect(posted()).toEqual([])
    expect(checks.at(-1)).toEqual([])
    box('docs').click()
    await flush()
    expect(['docs', 'docs/a', 'docs/b', 'docs/b/1', 'docs/c'].map(state)).toEqual(['mixed', 'true', 'true', 'true', 'false'])
    // The disabled node keeps its state, so its parent is not fully checked.
    expect(posted()).toEqual(['docs/a', 'docs/b', 'docs/b/1'])

    expect(checks[0]).toEqual(['docs/a'])

    // A disabled node is not checked by a click on it.
    box('docs/c').click()
    await flush()
    expect(state('docs/c')).toBe('false')
  })

  it('a tree that starts with checked keys keeps them when another node is checked', async () => {
    const markup = files('', true).replace('data-key="docs/a" aria-level="2" aria-selected="false" tabindex="-1" aria-checked="false"', 'data-key="docs/a" aria-level="2" aria-selected="false" tabindex="-1" aria-checked="true"')
    const host = await mount(markup)
    const root = host.firstElementChild as HTMLElement
    expect(byKey(root, 'docs/a').getAttribute('aria-checked')).toBe('true')
    byKey(root, 'pics').querySelector<HTMLElement>('[data-part="checkbox"]')!.click()
    await flush()
    expect(byKey(root, 'docs/a').getAttribute('aria-checked')).toBe('true')
    expect(byKey(root, 'docs').getAttribute('aria-checked')).toBe('mixed')
    expect(byKey(root, 'pics').getAttribute('aria-checked')).toBe('true')
  })

  describe('load-url', () => {
    const lazy = `<div role="tree" aria-label="Places" x-data="ispaTree({ loadUrl: '/api/districts', fieldNames: { key: 'uuid', title: 'name', children: 'children' } })">
      ${item('p1', 1, row('p1', '', true) + '<div role="group" hidden data-part="group"></div>', 'aria-expanded="false" tabindex="0"')}
      ${item('p2', 1, row('p2', '', true) + '<div role="group" hidden data-part="group"></div>', 'aria-expanded="false"')}
      <template data-part="node">${item('__key__', 2, row('__key__', '', true, 1) + '<div role="group" hidden></div>', 'aria-expanded="false"')}</template>
    </div>`

    it('load-url children load once and show the loading state', async () => {
      let resolve!: (value: unknown) => void
      const fetchStub = vi.fn(() => new Promise((r) => (resolve = r)))
      vi.stubGlobal('fetch', fetchStub)
      const host = await mount(lazy)
      const root = host.firstElementChild as HTMLElement
      const p1 = byKey(root, 'p1')
      const switcher = p1.querySelector<HTMLElement>('[data-part="switcher"]')!
      switcher.click()
      await flush()
      expect(fetchStub).toHaveBeenCalledTimes(1)
      expect(String((fetchStub.mock.calls[0] as unknown[])[0])).toBe('/api/districts?key=p1')
      expect(p1.getAttribute('aria-busy')).toBe('true')
      expect(p1.getAttribute('aria-expanded')).toBe('true')
      expect(p1.querySelector<HTMLElement>('[data-part="loading"]')!.hasAttribute('hidden')).toBe(false)
      expect(p1.querySelector<HTMLElement>('[data-part="arrow"]')!.hasAttribute('hidden')).toBe(true)
      // While it loads a second click does nothing.
      switcher.click()
      await flush()
      expect(fetchStub).toHaveBeenCalledTimes(1)
      expect(p1.getAttribute('aria-expanded')).toBe('true')

      resolve({ ok: true, json: async () => [{ uuid: 'p1-1', name: 'Quận 1', isLeaf: true }, { uuid: 'p1-2', name: 'Quận 2', isLeaf: true }] })
      await flush()
      expect(p1.hasAttribute('aria-busy')).toBe(false)
      expect(p1.querySelector<HTMLElement>('[data-part="loading"]')!.hasAttribute('hidden')).toBe(true)
      const first = byKey(root, 'p1-1')
      expect(first.querySelector('[data-part="title"]')!.textContent).toBe('Quận 1')
      expect(first.getAttribute('aria-level')).toBe('2')
      expect(first.getAttribute('aria-posinset')).toBe('1')
      expect(first.getAttribute('aria-setsize')).toBe('2')
      expect(first.hasAttribute('aria-expanded')).toBe(false)
      expect(first.querySelectorAll('[data-part="indent"]')).toHaveLength(1)
      expect(p1.querySelector<HTMLElement>('[role="group"]')!.hidden).toBe(false)
      expect(root.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1)

      // Closing and opening again does not load again.
      switcher.click()
      await flush()
      switcher.click()
      await flush()
      expect(fetchStub).toHaveBeenCalledTimes(1)
      expect(p1.getAttribute('aria-expanded')).toBe('true')
      // The new rows are in the keyboard order.
      press(p1, 'ArrowRight')
      await flush()
      expect(document.activeElement).toBe(first)
    })

    it('a saved key whose node is not loaded yet is posted until its own node posts it', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => [{ uuid: 'p1-1', name: 'One', isLeaf: true }, { uuid: 'p1-2', name: 'Two', isLeaf: true }] })))
      const host = await mount(`<form>${lazy.replaceAll('tabindex', 'aria-checked="false" tabindex')}</form>`.replace('<template', '<input type="hidden" name="paths[]" value="p1-1" data-part="unloaded" disabled><input type="hidden" name="paths[]" value="p2-9" data-part="unloaded" disabled><template'))
      const root = host.querySelector<HTMLElement>('[role="tree"]')!
      const sent = () => new FormData(host.querySelector('form')!).getAll('paths[]').sort()
      expect(sent()).toEqual(['p1-1', 'p2-9'])
      // A click elsewhere keeps them.
      press(byKey(root, 'p2'), ' ')
      await flush()
      expect(sent()).toEqual(['p1-1', 'p2', 'p2-9'])
      byKey(root, 'p1').querySelector<HTMLElement>('[data-part="switcher"]')!.click()
      await flush()
      expect(byKey(root, 'p1-1').getAttribute('aria-checked')).toBe('true')
      expect(sent()).toEqual(['p1-1', 'p2', 'p2-9'])
      press(byKey(root, 'p1-1'), ' ')
      await flush()
      expect(sent()).toEqual(['p2', 'p2-9'])
      host.querySelector('form')!.reset()
      await flush()
      expect(sent()).toEqual(['p1-1', 'p2-9'])
    })

    it('parentKeys: a saved key goes when its parent is cleared, also when Alpine starts again, and a reset brings it back', async () => {
      const markup = lazy.replaceAll('tabindex', 'aria-checked="false" tabindex').replace('ispaTree({', "ispaTree({ parentKeys: { 'p1-1': 'p1' },")
      const host = await mount(`<form>${markup}</form>`.replace('<template', '<input type="hidden" name="paths[]" value="p1-1" data-part="unloaded" disabled><input type="hidden" name="paths[]" value="p2-9" data-part="unloaded" disabled><template'))
      const root = host.querySelector<HTMLElement>('[role="tree"]')!
      const sent = () => new FormData(host.querySelector('form')!).getAll('paths[]').sort()
      expect([byKey(root, 'p1').getAttribute('aria-checked'), root.dataset.unplaced]).toEqual(['mixed', '1'])
      press(byKey(root, 'p1'), ' ')
      press(byKey(root, 'p1'), ' ')
      expect(sent()).toEqual(['p2-9'])
      Alpine.destroyTree(root)
      Alpine.initTree(root)
      expect(sent()).toEqual(['p2-9'])
      host.querySelector('form')!.reset()
      await flush()
      expect(sent()).toEqual(['p1-1', 'p2-9'])
    })

    it('a reset goes back to the first keys also after Alpine started again on the same tree', async () => {
      const host = await mount(`<form>${lazy.replaceAll('tabindex', 'aria-checked="false" tabindex')}</form>`)
      const root = host.querySelector<HTMLElement>('[role="tree"]')!
      press(byKey(root, 'p2'), ' ')
      await flush()
      Alpine.destroyTree(root)
      Alpine.initTree(root)
      expect(byKey(root, 'p2').getAttribute('aria-checked')).toBe('true')
      host.querySelector('form')!.reset()
      await flush()
      expect(byKey(root, 'p2').getAttribute('aria-checked')).toBe('false')
    })

    it('a failed load shows the error, closes the node and tries again on the next open', async () => {
      const fetchStub = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ ok: true, json: async () => [{ uuid: 'p1-1', name: 'Quận 1', isLeaf: true }] })
      vi.stubGlobal('fetch', fetchStub)
      const host = await mount(lazy)
      const root = host.firstElementChild as HTMLElement
      const p1 = byKey(root, 'p1')
      const switcher = p1.querySelector<HTMLElement>('[data-part="switcher"]')!
      switcher.click()
      await flush()
      const error = p1.querySelector<HTMLElement>('[data-part="error"]')!
      expect(error.getAttribute('role')).toBe('alert')
      expect(error.hidden).toBe(false)
      expect(error.textContent).not.toBe('')
      expect(p1.getAttribute('aria-expanded')).toBe('false')
      expect(p1.hasAttribute('aria-busy')).toBe(false)
      switcher.click()
      await flush()
      expect(fetchStub).toHaveBeenCalledTimes(2)
      expect(error.hidden).toBe(true)
      expect(byKey(root, 'p1-1')).toBeTruthy()
    })

    it('load-url failure shows the plain message and retries on the next open', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const fetchStub = vi.fn().mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) }).mockResolvedValue({ ok: true, json: async () => [{ uuid: 'p1-1', name: 'Quận 1', isLeaf: true }] })
      vi.stubGlobal('fetch', fetchStub)
      const host = await mount(lazy)
      const root = host.firstElementChild as HTMLElement
      const p1 = byKey(root, 'p1')
      const switcher = p1.querySelector<HTMLElement>('[data-part="switcher"]')!
      switcher.click()
      await flush()
      const error = p1.querySelector<HTMLElement>('[data-part="error"]')!
      // A visitor never reads "HTTP 500": the plain message is on the page, the raw error is in the console.
      expect(error.textContent).toBe('The items could not be loaded. Try again.')
      expect(error.getAttribute('role')).toBe('alert')
      expect(warn).toHaveBeenCalled()
      expect(String(warn.mock.calls[0]!.join(' '))).toContain('HTTP 500')
      // The page language comes from the strings tag.
      document.head.innerHTML = '<script type="application/json" data-ispa-strings>{"tree.error":"Không tải được danh sách. Vui lòng thử lại."}</script>'
      expect(p1.getAttribute('aria-expanded')).toBe('false')
      switcher.click()
      await flush()
      expect(fetchStub).toHaveBeenCalledTimes(2)
      expect(error.hidden).toBe(true)
      expect(error.textContent).toBe('')
      expect(byKey(root, 'p1-1')).toBeTruthy()
      document.head.innerHTML = ''
      warn.mockRestore()
    })

    it('a loaded leaf with an empty children list is a leaf', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => [{ uuid: 'leaf', name: 'Leaf', isLeaf: true, children: [] }] }))
      const host = await mount(lazy)
      const root = host.firstElementChild as HTMLElement
      byKey(root, 'p2').querySelector<HTMLElement>('[data-part="switcher"]')!.click()
      await flush()
      await flush()
      expect(byKey(root, 'leaf').hasAttribute('aria-expanded')).toBe(false)
    })

    it('a non-ok response counts as a failure', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }))
      const host = await mount(lazy)
      const root = host.firstElementChild as HTMLElement
      byKey(root, 'p2').querySelector<HTMLElement>('[data-part="switcher"]')!.click()
      await flush()
      expect(byKey(root, 'p2').querySelector<HTMLElement>('[data-part="error"]')!.hidden).toBe(false)
    })
  })
})
