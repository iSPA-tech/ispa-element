import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

type Listener = () => void
let dark = false
let listeners: Listener[] = []

beforeEach(() => {
  dark = false
  listeners = []
  vi.stubGlobal('matchMedia', (q: string) =>
    q.includes('reduce')
      ? { matches: false, media: q }
      : {
          get matches() {
            return dark
          },
          media: q,
          addEventListener: (_: string, fn: Listener) => listeners.push(fn),
          removeEventListener: (_: string, fn: Listener) => (listeners = listeners.filter((l) => l !== fn)),
        },
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.body.innerHTML = ''
})

const segmented = `
<div role="radiogroup" x-data="ispaThemeSwitch()">
  ${['light', 'dark', 'system']
    .map(
      (v, i) => `<button type="button" role="radio" data-part="option" aria-checked="${v === 'system'}" tabindex="${v === 'system' ? 0 : -1}"
    x-bind:aria-checked="choice === '${v}' ? 'true' : 'false'" x-bind:tabindex="choice === '${v}' ? 0 : -1"
    x-on:click="choose('${v}', $el)" x-on:keydown="key($event, ${i})">${v}</button>`,
    )
    .join('')}
</div>`
const toggle = `
<button type="button" aria-pressed="false" x-data="ispaThemeSwitch()" x-bind:aria-pressed="shown === 'dark' ? 'true' : 'false'" x-on:click="toggle($el)">t</button>`

const radios = (host: HTMLElement) => Array.from(host.querySelectorAll<HTMLElement>('[role="radio"]'))
const checked = (host: HTMLElement) => radios(host).map((r) => r.getAttribute('aria-checked'))

describe('ispaThemeSwitch', () => {
  it('starts on system, or on the stored choice', async () => {
    expect(checked(await mount(segmented))).toEqual(['false', 'false', 'true'])
    localStorage.setItem('ispa.theme', 'dark')
    expect(checked(await mount(segmented))).toEqual(['false', 'true', 'false'])
  })

  it('choosing dark sets data-theme, stores it and raises change', async () => {
    const host = await mount(segmented)
    const seen = vi.fn()
    host.firstElementChild!.addEventListener('change', (e) => seen((e as CustomEvent).detail))
    radios(host)[1]!.click()
    await flush()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('ispa.theme')).toBe('dark')
    expect(checked(host)).toEqual(['false', 'true', 'false'])
    expect(radios(host).map((r) => r.getAttribute('tabindex'))).toEqual(['-1', '0', '-1'])
    expect(seen).toHaveBeenCalledWith('dark')
  })

  it('arrow keys, Home and End choose as they move the focus, and wrap', async () => {
    const host = await mount(segmented)
    const press = async (i: number, key: string) => {
      radios(host)[i]!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      await flush()
    }
    await press(2, 'ArrowRight')
    expect(checked(host)).toEqual(['true', 'false', 'false'])
    expect(document.activeElement).toBe(radios(host)[0])
    await press(0, 'End')
    expect(checked(host)).toEqual(['false', 'false', 'true'])
    await press(2, 'ArrowLeft')
    expect(checked(host)).toEqual(['false', 'true', 'false'])
    await press(1, 'Home')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('system follows the OS change while open; another choice does not', async () => {
    const host = await mount(segmented)
    dark = true
    listeners.forEach((l) => l())
    expect(document.documentElement.dataset.theme).toBe('dark')
    radios(host)[0]!.click()
    await flush()
    dark = true
    listeners.forEach((l) => l())
    expect(document.documentElement.dataset.theme).toBe('light')
    radios(host)[2]!.click()
    await flush()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('two switches on a page stay in step', async () => {
    const a = await mount(segmented)
    const b = await mount(toggle)
    radios(a)[1]!.click()
    await flush()
    expect(b.querySelector('button')!.getAttribute('aria-pressed')).toBe('true')
    b.querySelector('button')!.click()
    await flush()
    expect(checked(a)).toEqual(['true', 'false', 'false'])
  })

  it('stops listening when removed', async () => {
    const host = await mount(segmented)
    expect(listeners).toHaveLength(1)
    host.remove()
    await flush()
    expect(listeners).toHaveLength(0)
  })

  it('toggle flips between light and dark and is pressed while dark', async () => {
    const host = await mount(toggle)
    const button = host.querySelector('button')!
    expect(button.getAttribute('aria-pressed')).toBe('false')
    button.click()
    await flush()
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(document.documentElement.dataset.theme).toBe('dark')
    button.click()
    await flush()
    expect(button.getAttribute('aria-pressed')).toBe('false')
    expect(localStorage.getItem('ispa.theme')).toBe('light')
  })
})
