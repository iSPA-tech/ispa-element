import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = (config = '{ pressed: false, count: 12 }') => `
<button type="button" aria-pressed="false" data-burst="false" x-data='ispaToggleButton(${config})' x-bind:aria-pressed="pressed ? 'true' : 'false'" x-bind:aria-busy="loading ? 'true' : null" x-bind:data-burst="burst ? 'true' : 'false'" x-on:click="toggle()">
  <span data-part="label">Like</span><span data-part="count" x-text="count">12</span>
</button>`

const button = (host: HTMLElement) => host.firstElementChild as HTMLButtonElement

describe('ispaToggleButton', () => {
  it('flips aria-pressed at once and raises ispa-toggle-button-change with the new state', async () => {
    const host = await mount(html())
    const seen: boolean[] = []
    button(host).addEventListener('ispa-toggle-button-change', (e) => seen.push((e as CustomEvent).detail.pressed))
    button(host).click()
    await flush()
    expect(button(host).getAttribute('aria-pressed')).toBe('true')
    button(host).click()
    await flush()
    expect(button(host).getAttribute('aria-pressed')).toBe('false')
    expect(seen).toEqual([true, false])
  })

  it('plays the burst for a press that switches it on and clears it after 400ms', async () => {
    const host = await mount(html())
    button(host).click()
    await flush()
    expect(button(host).dataset.burst).toBe('true')
    await new Promise((r) => setTimeout(r, 450))
    expect(button(host).dataset.burst).toBe('false')
  })

  it('ignores presses while loading and is busy', async () => {
    const host = await mount(html('{ loading: true }'))
    expect(button(host).getAttribute('aria-busy')).toBe('true')
    button(host).click()
    await flush()
    expect(button(host).getAttribute('aria-pressed')).toBe('false')
  })

  it('takes pressed, count and loading from ispa-toggle-button-set, so the page can revert a failed save', async () => {
    const host = await mount(html())
    button(host).click()
    await flush()
    button(host).dispatchEvent(new CustomEvent('ispa-toggle-button-set', { detail: { pressed: false, count: 12 } }))
    await flush()
    expect(button(host).getAttribute('aria-pressed')).toBe('false')
    expect(host.querySelector('[data-part="count"]')!.textContent).toBe('12')
    button(host).dispatchEvent(new CustomEvent('ispa-toggle-button-set', { detail: { loading: true } }))
    await flush()
    expect(button(host).getAttribute('aria-busy')).toBe('true')
  })
})
