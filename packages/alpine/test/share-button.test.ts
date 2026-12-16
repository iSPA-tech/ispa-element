import { afterEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const html = (native = true) => `
<details x-data='ispaShareButton({ url: "https://example.com/post", title: "A post", native: ${native} })' x-on:keydown="onKeydown($event)" x-on:focusout="onFocusout($event)">
  <summary x-on:click="onTrigger($event)">Share</summary>
  <div data-part="menu">
    <a href="https://x.com/1" data-part="a" x-on:click="afterLink()">X</a>
    <a href="https://x.com/2" data-part="b" x-on:click="afterLink()">Facebook</a>
    <button type="button" data-part="c">Copy link</button>
  </div>
</details>`

const details = (host: HTMLElement) => host.firstElementChild as HTMLDetailsElement
const part = (host: HTMLElement, name: string) => host.querySelector<HTMLElement>(`[data-part="${name}"]`)!
const key = (el: HTMLElement, k: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
const click = (el: HTMLElement) => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

describe('ispaShareButton', () => {
  it('with the Web Share API a press opens the share sheet, not the menu', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { share })
    const host = await mount(html())
    const event = click(host.querySelector('summary')!)
    await flush()
    expect(event.defaultPrevented).toBe(true)
    expect(share).toHaveBeenCalledWith({ url: 'https://example.com/post', title: 'A post' })
    expect(details(host).open).toBe(false)
  })

  it('a cancelled sheet is silent; a refused one opens the menu', async () => {
    vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError')) })
    const host = await mount(html())
    click(host.querySelector('summary')!)
    await flush()
    expect(details(host).open).toBe(false)

    vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new DOMException('no', 'NotAllowedError')) })
    click(host.querySelector('summary')!)
    await flush()
    expect(details(host).open).toBe(true)
  })

  it('without the API, or with native off, the press is left to the browser and the menu opens', async () => {
    vi.stubGlobal('navigator', {})
    const host = await mount(html())
    expect(click(host.querySelector('summary')!).defaultPrevented).toBe(false)
    vi.stubGlobal('navigator', { share: vi.fn() })
    const off = await mount(html(false))
    expect(click(off.querySelector('summary')!).defaultPrevented).toBe(false)
  })

  it('Escape closes the menu and returns the focus to the button', async () => {
    vi.stubGlobal('navigator', {})
    const host = await mount(html())
    details(host).open = true
    part(host, 'b').focus()
    key(part(host, 'b'), 'Escape')
    await flush()
    expect(details(host).open).toBe(false)
    expect(document.activeElement).toBe(host.querySelector('summary'))
  })

  it('arrow keys, Home and End move between the items and wrap', async () => {
    vi.stubGlobal('navigator', {})
    const host = await mount(html())
    details(host).open = true
    part(host, 'a').focus()
    key(part(host, 'a'), 'ArrowDown')
    expect(document.activeElement).toBe(part(host, 'b'))
    key(part(host, 'b'), 'End')
    expect(document.activeElement).toBe(part(host, 'c'))
    key(part(host, 'c'), 'ArrowDown')
    expect(document.activeElement).toBe(part(host, 'a'))
    key(part(host, 'a'), 'ArrowUp')
    expect(document.activeElement).toBe(part(host, 'c'))
  })

  it('ArrowDown on the button opens the menu and focuses the first item', async () => {
    vi.stubGlobal('navigator', {})
    const host = await mount(html())
    key(host.querySelector('summary')!, 'ArrowDown')
    expect(details(host).open).toBe(true)
    await new Promise((r) => requestAnimationFrame(() => r(null)))
    expect(document.activeElement).toBe(part(host, 'a'))
  })

  it('closes on a press outside, when the focus leaves, and after a link', async () => {
    vi.stubGlobal('navigator', {})
    const host = await mount(html())
    details(host).open = true
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(details(host).open).toBe(false)
    details(host).open = true
    host.querySelector('summary')!.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(details(host).open).toBe(true)
    const outside = document.createElement('button')
    document.body.append(outside)
    host.querySelector('summary')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }))
    expect(details(host).open).toBe(false)
    details(host).open = true
    click(part(host, 'a'))
    await new Promise((r) => setTimeout(r))
    expect(details(host).open).toBe(false)
  })

  it('stops listening for presses when it is removed', async () => {
    vi.stubGlobal('navigator', {})
    const remove = vi.spyOn(document, 'removeEventListener')
    const host = await mount(html())
    host.remove()
    await flush()
    expect(remove.mock.calls.map((c) => c[0])).toContain('pointerdown')
  })
})
