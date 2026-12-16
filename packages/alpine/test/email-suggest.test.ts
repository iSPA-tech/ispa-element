import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaEmailSuggest } from '../src/email-suggest.ts'
import { flush, mount } from './alpine.ts'

// The coordinator registers `ispaEmailSuggest` in `src/index.ts`; the test registers it itself.
Alpine.data('ispaEmailSuggest', ispaEmailSuggest)

afterEach(() => {
  document.body.innerHTML = ''
})

const markup = (domains = '', template = 'Did you mean {email}?') => `
  <span class="i-input">
    <input type="email" name="e">
    <span aria-live="polite" data-part="suggestion" data-template="${template}" x-data="ispaEmailSuggest(${domains})">
      <span data-part="suggestion-text" hidden><span data-part="before"></span><button type="button" data-part="apply"></button><span data-part="after"></span></span>
    </span>
  </span>`
const type = (host: Element, value: string) => {
  const input = host.querySelector('input')!
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
const blur = (host: Element) => host.querySelector('input')!.dispatchEvent(new FocusEvent('blur'))
const text = (host: Element) => host.querySelector<HTMLElement>('[data-part="suggestion-text"]')!

describe('ispaEmailSuggest', () => {
  it('shows nothing until the field loses the focus, then the sentence with the address in a button', async () => {
    const host = await mount(markup())
    type(host, 'name@gmial.com')
    expect(text(host).hidden).toBe(true)
    blur(host)
    expect(text(host).hidden).toBe(false)
    expect(text(host).textContent).toBe('Did you mean name@gmail.com?')
    expect(host.querySelector('[data-part="apply"]')!.textContent).toBe('name@gmail.com')
  })

  it('shows nothing for a correct address, an unknown domain, an empty value or no @', async () => {
    const host = await mount(markup())
    for (const value of ['name@gmail.com', 'name@company.vn', '', 'name']) {
      type(host, value)
      blur(host)
      expect(text(host).hidden, value).toBe(true)
    }
  })

  it('the button puts the address in the field, fires input, hides the line and focuses the field', async () => {
    const host = await mount(markup())
    const seen: string[] = []
    host.querySelector('input')!.addEventListener('input', (e) => seen.push((e.target as HTMLInputElement).value))
    type(host, 'name@hotmial.com')
    blur(host)
    host.querySelector<HTMLElement>('[data-part="apply"]')!.click()
    await flush()
    expect(host.querySelector('input')!.value).toBe('name@hotmail.com')
    expect(seen.at(-1)).toBe('name@hotmail.com')
    expect(text(host).hidden).toBe(true)
    expect(document.activeElement).toBe(host.querySelector('input'))
  })

  it('typing clears the line, and the typed text is never changed by a suggestion', async () => {
    const host = await mount(markup())
    type(host, 'name@gmial.com')
    blur(host)
    expect(host.querySelector('input')!.value).toBe('name@gmial.com')
    type(host, 'name@gmial.co')
    expect(text(host).hidden).toBe(true)
  })

  it('takes its own domains and the sentence of the page language', async () => {
    const host = await mount(markup("{ domains: ['company.vn'] }", 'Ý bạn là {email}?'))
    type(host, 'name@gmial.com')
    blur(host)
    expect(text(host).hidden).toBe(true)
    type(host, 'name@compny.vn')
    blur(host)
    expect(text(host).textContent).toBe('Ý bạn là name@company.vn?')
  })
})
