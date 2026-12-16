import { afterEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('style')
})

const html = (group: boolean, position = 'end') => `
<div data-state="closed" x-data='ispaFloatButton({ group: ${group}, position: "${position}" })' x-bind:data-state="open ? 'open' : 'closed'" x-on:keydown="onKeydown($event)">
  ${group ? `<button type="button" data-part="trigger" aria-expanded="false" x-bind:aria-expanded="open" x-on:click="toggle()">Contact</button>` : ''}
  <ul data-part="list" x-bind:inert="hidden ? '' : null">
    <li><a href="tel:1" data-part="item" data-i="0" x-on:click="choose(0, true)">Call</a></li>
    <li><button type="button" data-part="item" data-i="1" x-on:click="choose(1, false)">Chat</button></li>
  </ul>
</div>`

const root = (host: HTMLElement) => host.firstElementChild as HTMLElement
const q = (host: HTMLElement, sel: string) => host.querySelector<HTMLElement>(sel)!

describe('ispaFloatButton', () => {
  it('without a group the list is never inert and there is no state to open', async () => {
    const host = await mount(html(false))
    expect(q(host, '[data-part="list"]').hasAttribute('inert')).toBe(false)
  })

  it('a group is inert while closed and opens and closes from the main button', async () => {
    const host = await mount(html(true))
    expect(q(host, '[data-part="list"]').hasAttribute('inert')).toBe(true)
    q(host, '[data-part="trigger"]').click()
    await flush()
    expect(root(host).getAttribute('data-state')).toBe('open')
    expect(q(host, '[data-part="trigger"]').getAttribute('aria-expanded')).toBe('true')
    expect(q(host, '[data-part="list"]').hasAttribute('inert')).toBe(false)
    q(host, '[data-part="trigger"]').click()
    await flush()
    expect(root(host).getAttribute('data-state')).toBe('closed')
  })

  it('a button item raises the select event with its index, a link does not, and either closes the group', async () => {
    const host = await mount(html(true))
    const select = vi.fn()
    root(host).addEventListener('ispa-float-button-select', (e) => select((e as CustomEvent).detail))
    q(host, '[data-part="trigger"]').click()
    await flush()
    q(host, '[data-i="1"]').click()
    await flush()
    expect(select).toHaveBeenCalledWith({ index: 1 })
    expect(root(host).getAttribute('data-state')).toBe('closed')
    q(host, '[data-part="trigger"]').click()
    await flush()
    q(host, '[data-i="0"]').addEventListener('click', (e) => e.preventDefault())
    q(host, '[data-i="0"]').click()
    await flush()
    expect(select).toHaveBeenCalledTimes(1)
    expect(root(host).getAttribute('data-state')).toBe('closed')
  })

  it('Escape closes the group and returns the focus to the main button; a press outside closes it too', async () => {
    const host = await mount(html(true))
    q(host, '[data-part="trigger"]').click()
    await flush()
    q(host, '[data-i="1"]').focus()
    q(host, '[data-i="1"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flush()
    expect(root(host).getAttribute('data-state')).toBe('closed')
    expect(document.activeElement).toBe(q(host, '[data-part="trigger"]'))
    q(host, '[data-part="trigger"]').click()
    await flush()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flush()
    expect(root(host).getAttribute('data-state')).toBe('closed')
  })

  it('keeps the offset variable for its side and removes it when it is removed', async () => {
    const host = await mount(html(false, 'start'))
    expect(document.documentElement.style.getPropertyValue('--ispa-float-offset-start')).toMatch(/^calc\(env\(safe-area-inset-bottom\) \+ \d+px\)$/)
    expect(document.documentElement.style.getPropertyValue('--ispa-float-offset-end')).toBe('')
    host.remove()
    await flush()
    expect(document.documentElement.style.getPropertyValue('--ispa-float-offset-start')).toBe('')
  })
})
