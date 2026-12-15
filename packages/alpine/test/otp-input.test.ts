import { afterEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = (config = "{ length: 6, kind: 'numeric', masked: false }") => `
<div x-data="ispaOtp(${config})">
  ${Array.from({ length: 6 }, () => '<div data-part="cell" aria-hidden="true"></div>').join('')}
  <input type="text" maxlength="6" x-on:input="onInput($event)" x-on:paste="onPaste($event)" x-on:focus="onFocus()" x-on:blur="onBlur()">
</div>`
const input = () => document.querySelector<HTMLInputElement>('input')!
const cells = () => [...document.querySelectorAll<HTMLElement>('[data-part="cell"]')]
const text = () => cells().map((c) => c.textContent).join('')
const type = async (value: string) => {
  input().value = value
  input().dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}
const paste = async (value: string) => {
  const event = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown }
  event.clipboardData = { getData: () => value }
  input().dispatchEvent(event)
  await flush()
}

describe('ispaOtp', () => {
  it('typing fills the cells and drops what the field does not accept', async () => {
    await mount(html())
    await type('1a2')
    expect(text()).toBe('12')
    expect(input().value).toBe('12')
  })

  it('pasting "12 34-56" fills six cells', async () => {
    await mount(html())
    await paste('12 34-56')
    expect(text()).toBe('123456')
    expect(input().value).toBe('123456')
  })

  it('alphanumeric upper-cases', async () => {
    await mount(html("{ length: 6, kind: 'alphanumeric', masked: false }"))
    await type('ab1')
    expect(text()).toBe('AB1')
  })

  it('masked shows dots but keeps the real value', async () => {
    await mount(html("{ length: 6, kind: 'numeric', masked: true }"))
    await type('123')
    expect(text()).toBe('•••')
    expect(input().value).toBe('123')
  })

  it('the next cell is active while focused and none after blur', async () => {
    await mount(html())
    await type('12')
    input().dispatchEvent(new Event('focus'))
    await flush()
    expect(cells().map((c) => c.dataset.active)).toEqual([undefined, undefined, 'true', undefined, undefined, undefined])
    input().dispatchEvent(new Event('blur'))
    await flush()
    expect(cells().some((c) => c.dataset.active === 'true')).toBe(false)
  })

  it('raises ispa-otp-complete once per finished code', async () => {
    const host = await mount(html())
    const seen = vi.fn()
    host.firstElementChild!.addEventListener('ispa-otp-complete', (e) => seen((e as CustomEvent).detail))
    await type('123456')
    await type('123456')
    expect(seen).toHaveBeenCalledTimes(1)
    expect(seen).toHaveBeenCalledWith({ value: '123456' })
    await type('12345')
    await type('123455')
    expect(seen).toHaveBeenCalledTimes(2)
  })

  it('draws the value already in the field on start', async () => {
    await mount(html().replace('maxlength="6"', 'maxlength="6" value="98"'))
    expect(text()).toBe('98')
  })
})
