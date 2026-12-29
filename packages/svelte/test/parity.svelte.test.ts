// @vitest-environment jsdom
import { createRawSnippet, flushSync, mount, unmount } from 'svelte'
import { afterEach, describe, expect, it } from 'vitest'
import { ISwitch, ITree } from '../src/index.ts'

afterEach(() => void (document.body.innerHTML = ''))

describe('ITree without nodes', () => {
  it('says that there is no data, or draws `empty`, and shows the nodes when they arrive', () => {
    const props = $state({ items: [] as { key: string; title: string }[], empty: undefined as undefined | string | ReturnType<typeof createRawSnippet>, class: 'mine' })
    const tree = mount(ITree, { target: document.body, props: props as never })
    const empty = () => document.querySelector<HTMLElement>('[data-part="empty"]')
    expect(empty()!.textContent).toBe('No data')
    expect(empty()!.className).toBe('ispa-tree__empty mine')
    expect(document.querySelector('ispa-tree')).toBeNull()
    props.empty = 'Nothing here'
    flushSync()
    expect(empty()!.textContent).toBe('Nothing here')
    props.empty = createRawSnippet(() => ({ render: () => '<b>Bold</b>' }))
    flushSync()
    expect(empty()!.querySelector('b')!.textContent).toBe('Bold')
    props.items = [{ key: 'a', title: 'Alpha' }]
    flushSync()
    expect(empty()).toBeNull()
    expect(document.querySelector('ispa-tree li')!.textContent).toContain('Alpha')
    void unmount(tree)
  })
})

describe('ISwitch texts', () => {
  const draw = (props: Record<string, unknown>) => {
    document.body.innerHTML = ''
    mount(ISwitch, { target: document.body, props })
    flushSync()
    return document.querySelector('label')
  }
  it('writes both texts, for the style sheet to show the one of the state', () => {
    const label = draw({ textOn: 'Open', textOff: 'Closed' })!
    expect(label.querySelector('.ispa-switch__text-on')!.textContent).toBe('Open')
    expect(label.querySelector('.ispa-switch__text-off')!.textContent).toBe('Closed')
  })
  it('shows a text for off alone', () => {
    const label = draw({ textOff: 'Closed' })!
    expect(label.querySelector('.ispa-switch__text-on')).toBeNull()
    expect(label.querySelector('.ispa-switch__text-off')!.textContent).toBe('Closed')
  })
  it('keeps one text for both states when only textOn is given', () => {
    const label = draw({ textOn: 'Notify me' })!
    expect(label.querySelector('.ispa-switch__text-on')).toBeNull()
    expect(label.textContent!.trim()).toBe('Notify me')
  })
})
