import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaCollapse } from '../src/collapse.ts'
import { flush, mount } from './alpine.ts'

// The coordinator registers `ispaCollapse` in `src/index.ts`; the test registers it itself.
Alpine.data('ispaCollapse', ispaCollapse)

afterEach(() => {
  document.body.innerHTML = ''
})

const panels = (open: string[]) =>
  ['a', 'b', 'c']
    .map((key) => `<details data-part="panel" data-key="${key}" ${open.includes(key) ? 'open' : ''}><summary data-part="header">Panel ${key}</summary><div>Body ${key}</div></details>`)
    .join('')
const markup = (accordion: boolean, open: string[]) => `<div x-data="ispaCollapse({ accordion: ${accordion} })">${panels(open)}</div>`
const state = (root: Element) => Array.from(root.querySelectorAll<HTMLDetailsElement>(':scope > details')).map((d) => d.open)

describe('ispaCollapse', () => {
  it('accordion opens one panel and closes the others', async () => {
    const host = await mount(markup(true, ['a']))
    const root = host.firstElementChild as HTMLElement
    const details = Array.from(root.querySelectorAll('details'))
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))

    details[1]!.open = true
    await flush()
    expect(state(root)).toEqual([false, true, false])
    expect(changes.at(-1)).toBe('b')

    // A click on a header opens that panel and closes the open one, as the browser does for it.
    details[2]!.querySelector('summary')!.click()
    await flush()
    expect(state(root)).toEqual([false, false, true])
    expect(changes.at(-1)).toBe('c')

    // Closing the open panel leaves none, and the value is null (Alpine turns undefined into {}).
    details[2]!.open = false
    await flush()
    expect(state(root)).toEqual([false, false, false])
    expect(changes.at(-1)).toBeNull()
  })

  it('accordion keeps the first one when the server sent several', async () => {
    const host = await mount(markup(true, ['b', 'c']))
    expect(state(host.firstElementChild!)).toEqual([false, true, false])
  })

  it('without accordion every panel keeps its own state and change lists the open keys', async () => {
    const host = await mount(markup(false, ['a']))
    const root = host.firstElementChild as HTMLElement
    const details = Array.from(root.querySelectorAll('details'))
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))

    details[2]!.open = true
    await flush()
    expect(state(root)).toEqual([true, false, true])
    expect(changes.at(-1)).toEqual(['a', 'c'])
    details[0]!.open = false
    await flush()
    expect(changes.at(-1)).toEqual(['c'])
  })

  it('a collapse inside a panel does not close the panels of the one around it', async () => {
    const inner = `<div x-data="ispaCollapse({ accordion: true })"><details data-part="panel" data-key="i1"><summary>I1</summary>x</details><details data-part="panel" data-key="i2" open><summary>I2</summary>y</details></div>`
    const host = await mount(`<div x-data="ispaCollapse({ accordion: true })"><details data-part="panel" data-key="a" open><summary>A</summary>${inner}</details><details data-part="panel" data-key="b"><summary>B</summary>z</details></div>`)
    const outer = host.firstElementChild as HTMLElement
    const innerRoot = outer.querySelector('details')!.querySelector('[x-data]') as HTMLElement
    innerRoot.querySelector<HTMLDetailsElement>('details')!.open = true
    await flush()
    expect(state(innerRoot)).toEqual([true, false])
    expect(state(outer)).toEqual([true, false])
  })
})

describe('ispaCollapse reveal', () => {
  const field = (body: string) => body.replace('Body b', '<input id="field">')
  const reveal = (el: Element) => el.dispatchEvent(new CustomEvent('ispa:reveal', { bubbles: true }))

  it('opens the closed panel that holds the field that raised ispa:reveal', async () => {
    const host = await mount(field(markup(false, ['a'])))
    const root = host.firstElementChild as HTMLElement
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))
    reveal(root.querySelector('#field')!)
    await flush()
    expect(state(root)).toEqual([true, true, false])
    expect(changes.at(-1)).toEqual(['a', 'b'])
  })

  it('in accordion mode it closes the others, and an open panel stays open', async () => {
    const host = await mount(field(markup(true, ['a'])))
    const root = host.firstElementChild as HTMLElement
    reveal(root.querySelector('#field')!)
    await flush()
    expect(state(root)).toEqual([false, true, false])
    reveal(root.querySelector('#field')!)
    await flush()
    expect(state(root)).toEqual([false, true, false])
  })
})
