import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IShareButton, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mounted: Array<{ unmount: () => void }> = []
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.unstubAllGlobals()
  Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
})

const noShare = () => vi.stubGlobal('navigator', {})
const mountIt = (props: Record<string, unknown> = {}) => {
  const w = mount(IShareButton, { props: { url: 'https://example.com/post', title: 'A post', ...props }, global: { plugins: [IspaElement] }, attachTo: document.body })
  mounted.push(w)
  return w
}
const links = (w: ReturnType<typeof mountIt>) => w.findAll('[data-part="menu"] a')

describe('IShareButton', () => {
  it('is a details element with a named button and a menu of links in the markup, so it works without a script', () => {
    noShare()
    const w = mountIt()
    expect(w.element.tagName).toBe('DETAILS')
    expect(w.get('summary').text()).toBe('Share')
    expect(links(w).map((a) => a.text())).toEqual(['Facebook', 'X', 'LinkedIn', 'Email'])
    expect(links(w).map((a) => a.attributes('data-target'))).toEqual(['facebook', 'x', 'linkedin', 'email'])
  })

  it('builds the share links from the url and the title, opening in a new tab without leaking the opener', () => {
    noShare()
    const w = mountIt({ url: 'https://example.com/a b', title: 'Spring & sale' })
    const [facebook, x, linkedin, email] = links(w)
    expect(facebook!.attributes('href')).toBe(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent('https://example.com/a b')}`)
    expect(x!.attributes('href')).toContain(`text=${encodeURIComponent('Spring & sale')}`)
    expect(linkedin!.attributes('href')).toContain('linkedin.com/sharing/share-offsite/?url=')
    expect(email!.attributes('href')).toMatch(/^mailto:\?subject=/)
    for (const a of [facebook!, x!, linkedin!]) {
      expect(a.attributes('target')).toBe('_blank')
      expect(a.attributes('rel')).toBe('noopener noreferrer')
    }
    expect(email!.attributes('target')).toBeUndefined()
  })

  it('uses the current page when no url is given', async () => {
    noShare()
    const w = mountIt({ url: '' })
    await nextTick()
    expect(links(w)[0]!.attributes('href')).toContain(encodeURIComponent(location.href))
  })

  it('offers only the targets asked for, in that order, and no copy item when copy is off', () => {
    noShare()
    const w = mountIt({ targets: ['email', 'x'], copy: false })
    expect(links(w).map((a) => a.attributes('data-target'))).toEqual(['email', 'x'])
    expect(w.find('.i-copy-button').exists()).toBe(false)
    expect(mountIt().find('.i-copy-button').exists()).toBe(true)
  })

  it('has a copy-link item with the strings of the page', () => {
    noShare()
    const w = mountIt()
    expect(w.get('.i-copy-button button').text()).toBe('Copy link')
    const named = mountIt({ label: 'Chia sẻ' })
    expect(named.get('summary').text()).toBe('Chia sẻ')
  })

  it('with the Web Share API a press opens the share sheet, not the menu', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { share })
    const w = mountIt()
    await w.get('summary').trigger('click')
    await nextTick()
    expect(share).toHaveBeenCalledWith({ url: 'https://example.com/post', title: 'A post' })
    expect((w.element as HTMLDetailsElement).open).toBe(false)
  })

  it('a cancelled share sheet is silent: no menu, no error', async () => {
    vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError')) })
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const w = mountIt()
    await w.get('summary').trigger('click')
    await new Promise((r) => setTimeout(r))
    expect((w.element as HTMLDetailsElement).open).toBe(false)
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })

  it('a refused share falls back to the menu', async () => {
    vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new DOMException('no', 'NotAllowedError')) })
    const w = mountIt()
    await w.get('summary').trigger('click')
    await new Promise((r) => setTimeout(r))
    expect((w.element as HTMLDetailsElement).open).toBe(true)
  })

  it('native off always shows the menu', async () => {
    const share = vi.fn()
    vi.stubGlobal('navigator', { share })
    const w = mountIt({ native: false })
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    w.get('summary').element.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(false)
    expect(share).not.toHaveBeenCalled()
  })

  it('Escape closes the menu and returns the focus to the button', async () => {
    noShare()
    const w = mountIt()
    ;(w.element as HTMLDetailsElement).open = true
    ;(links(w)[1]!.element as HTMLElement).focus()
    await links(w)[1]!.trigger('keydown', { key: 'Escape' })
    expect((w.element as HTMLDetailsElement).open).toBe(false)
    expect(document.activeElement).toBe(w.get('summary').element)
  })

  it('arrow keys, Home and End move between the items and wrap', async () => {
    noShare()
    const w = mountIt()
    ;(w.element as HTMLDetailsElement).open = true
    const items = [...links(w).map((a) => a.element as HTMLElement), w.get('.i-copy-button button').element as HTMLElement]
    items[0]!.focus()
    await links(w)[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[1])
    await links(w)[1]!.trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(items[4])
    await w.get('.i-copy-button button').trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[0])
    await links(w)[0]!.trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(items[4])
  })

  it('ArrowDown on the button opens the menu', async () => {
    noShare()
    const w = mountIt()
    await w.get('summary').trigger('keydown', { key: 'ArrowDown' })
    expect((w.element as HTMLDetailsElement).open).toBe(true)
  })

  it('closes on a press outside, when the focus leaves, and after a link is chosen', async () => {
    noShare()
    const w = mountIt()
    const details = w.element as HTMLDetailsElement
    details.open = true
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(details.open).toBe(false)
    details.open = true
    await w.get('summary').trigger('pointerdown')
    expect(details.open).toBe(true)
    const outside = document.createElement('button')
    document.body.append(outside)
    await w.get('summary').trigger('focusout', { relatedTarget: outside })
    expect(details.open).toBe(false)
    outside.remove()
    details.open = true
    await links(w)[0]!.trigger('click')
    await new Promise((r) => setTimeout(r))
    expect(details.open).toBe(false)
  })

  it('escapes what the page gives it inside the links', () => {
    noShare()
    const w = mountIt({ url: 'https://e.com/?a="><script>alert(1)</script>', title: '"><img src=x onerror=alert(2)>' })
    expect(w.find('script, img').exists()).toBe(false)
    expect(new URL(links(w)[1]!.attributes('href')!).searchParams.get('text')).toBe('"><img src=x onerror=alert(2)>')
  })

  it('matches its contract', () => {
    expectContract(IShareButton, 'share-button')
  })

  it('gives every menu row one height and hover, the copy row included', () => {
    const w = mount(IShareButton, { props: { url: 'https://example.com', title: 'T' }, global: { plugins: [IspaElement] } })
    for (const link of w.findAll('[data-part="menu"] a')) expect(link.classes()).toEqual(expect.arrayContaining(['min-h-11', 'w-full', 'rounded-md', 'hover:bg-surface-hover']))
    expect(w.get('[data-part="menu"] li:last-child').classes()).toEqual(expect.arrayContaining(['[&_button]:min-h-11', '[&_button]:w-full', '[&_button:hover]:bg-surface-hover']))
  })
})
