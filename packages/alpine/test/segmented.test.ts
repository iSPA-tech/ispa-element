import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, flush } from './alpine.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const markup = (value: string, disabled = '') => `
  <div x-data="ispaSegmented({ value: '${value}', values: ['day', 'week', 'month'] })" role="radiogroup" aria-label="Range">
    <span data-part="indicator" hidden></span>
    <button type="button" role="radio" aria-checked="${value === 'day'}" tabindex="${value === 'day' ? 0 : -1}">Day</button>
    <button type="button" role="radio" aria-checked="${value === 'week'}" tabindex="${value === 'week' ? 0 : -1}" ${disabled}>Week</button>
    <button type="button" role="radio" aria-checked="${value === 'month'}" tabindex="${value === 'month' ? 0 : -1}">Month</button>
  </div>`

const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
const state = (root: Element) => Array.from(root.querySelectorAll('[role="radio"]')).map((r) => `${r.getAttribute('aria-checked')}:${r.getAttribute('tabindex')}`)

describe('ispaSegmented', () => {
  it('compares values as text', async () => {
    const host = await mount(markup('2').replace("['day', 'week', 'month']", '[1, 2, 3]'))
    expect(state(host.firstElementChild!)).toEqual(['false:-1', 'true:0', 'false:-1'])
  })
  it('segmented arrow keys move selection', async () => {
    const host = await mount(markup('day'))
    const root = host.firstElementChild as HTMLElement
    const radios = Array.from(root.querySelectorAll<HTMLElement>('[role="radio"]'))
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))

    press(radios[0]!, 'ArrowRight')
    await flush()
    expect(state(root)).toEqual(['false:-1', 'true:0', 'false:-1'])
    expect(document.activeElement).toBe(radios[1])
    // Left from the first option wraps to the last one.
    press(radios[1]!, 'ArrowLeft')
    press(radios[0]!, 'ArrowLeft')
    await flush()
    expect(state(root)).toEqual(['false:-1', 'false:-1', 'true:0'])
    press(radios[2]!, 'Home')
    await flush()
    expect(state(root)).toEqual(['true:0', 'false:-1', 'false:-1'])
    expect(changes).toEqual(['week', 'day', 'month', 'day'])
    expect((Alpine.$data(root) as { value: string }).value).toBe('day')
  })

  it('selects on click and skips a disabled option with the keys', async () => {
    const host = await mount(markup('day', 'aria-disabled="true"'))
    const root = host.firstElementChild as HTMLElement
    const radios = Array.from(root.querySelectorAll<HTMLElement>('[role="radio"]'))
    radios[1]!.click()
    await flush()
    expect(state(root)).toEqual(['true:0', 'false:-1', 'false:-1'])
    press(radios[0]!, 'ArrowRight')
    await flush()
    expect(state(root)).toEqual(['false:-1', 'false:-1', 'true:0'])
    radios[0]!.click()
    await flush()
    expect(state(root)).toEqual(['true:0', 'false:-1', 'false:-1'])
  })

  it('follows a value set from outside and places the indicator', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    const host = await mount(markup('week'))
    const root = host.firstElementChild as HTMLElement
    const indicator = root.querySelector<HTMLElement>('[data-part="indicator"]')!
    expect(indicator.hidden).toBe(false)
    expect(indicator.style.getPropertyValue('--w')).toBe('0px')

    ;(Alpine.$data(root) as { value: string | null }).value = 'month'
    await flush()
    expect(state(root)).toEqual(['false:-1', 'false:-1', 'true:0'])
    // Nothing chosen: no indicator, and the first option is the tab stop.
    ;(Alpine.$data(root) as { value: string | null }).value = null
    await flush()
    expect(state(root)).toEqual(['false:0', 'false:-1', 'false:-1'])
    expect(indicator.hidden).toBe(true)
  })
})
