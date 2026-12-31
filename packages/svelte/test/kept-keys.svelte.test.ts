// @vitest-environment jsdom
import { flushSync, mount, tick, unmount } from 'svelte'
import { afterEach, describe, expect, it } from 'vitest'
import { IChipGroup, ITree } from '../src/index.ts'

// A key that the page holds and whose option or node is not loaded yet: nobody can see it, so a click elsewhere must not take it away.
let mounted: object | undefined
afterEach(async () => {
  if (mounted) await unmount(mounted)
  document.body.innerHTML = ''
})
const posted = (form: HTMLFormElement) => [...new FormData(form)].map(([name, value]) => `${name}=${String(value)}`)
const inForm = (component: unknown, props: Record<string, unknown>) => {
  const form = document.body.appendChild(document.createElement('form'))
  mounted = mount(component as typeof IChipGroup, { target: form, props: props as never })
  flushSync()
  return form
}

describe('a key that is not loaded yet', () => {
  it('stays in the value of a chip group, first in the list, and is posted', async () => {
    const props = $state<Record<string, unknown>>({ label: 'Type', multiple: true, name: 'type', value: ['later', 'b'], options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] })
    let given: unknown
    const form = inForm(IChipGroup, { ...props, onchange: (value: unknown) => (given = value) })
    expect(posted(form)).toEqual(['type[]=later', 'type[]=b'])
    form.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click()
    await tick()
    expect(given).toEqual(['later', 'a', 'b'])
    expect(posted(form)).toEqual(['type[]=later', 'type[]=a', 'type[]=b'])
  })

  it('stays in the keys of a tree, and is posted', async () => {
    let given: unknown
    const form = inForm(ITree, { items: [{ key: 'a', title: 'A', lazy: true }, { key: 'b', title: 'B' }], checkable: true, name: 'rights', checked: ['a1'], loadData: () => {}, oncheck: (keys: unknown) => (given = keys) })
    await tick()
    expect(posted(form)).toEqual(['rights=a1'])
    form.querySelector<HTMLInputElement>('input[value="b"]')!.click()
    await tick()
    expect(given).toEqual(['a1', 'b'])
    expect(posted(form)).toEqual(['rights=a1', 'rights=b'])
  })

  it('goes with its parent when `parentKeys` says so, and only then', async () => {
    let given: unknown
    const props = { items: [{ key: 'a', title: 'A', lazy: true }, { key: 'b', title: 'B' }], checkable: true, name: 'rights', checked: ['a1', 'old'], parentKeys: { a1: 'a' }, loadData: () => {}, oncheck: (keys: unknown) => (given = keys) }
    const form = inForm(ITree, props)
    // The script of the tag arrives after the component.
    await customElements.whenDefined('ispa-tree')
    const press = async () => {
      form.querySelector<HTMLElement>('[role="treeitem"][data-key="a"] [data-part="checkbox"]')!.click()
      await tick()
    }
    expect(form.querySelector('ispa-tree')!.getAttribute('data-unplaced')).toBe('1')
    await press()
    expect(given).toEqual(['a1', 'old', 'a'])
    await press()
    expect(given).toEqual(['old'])
    expect(posted(form)).toEqual(['rights=old'])
  })

  it('is posted by a tree whose nodes did not load at all', () => {
    expect(posted(inForm(ITree, { items: [], checkable: true, name: 'rights', checked: ['a1'] }))).toEqual(['rights=a1'])
  })

  it.each([
    ['chip group', IChipGroup, { label: 'Type', multiple: true, name: 'type', value: ['x', 'x'], options: [{ value: 'a', label: 'A' }] }],
    ['tree', ITree, { items: [{ key: 'a', title: 'A' }], checkable: true, name: 'type', checked: ['x', 'x'] }],
  ])('that the page holds twice does not break a %s', (_name, component, props) => {
    expect(posted(inForm(component, props)).every((field) => /^type(\[\])?=x$/.test(field))).toBe(true)
  })
})
