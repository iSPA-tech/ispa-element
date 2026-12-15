import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = (value: unknown = 50) => `
<div id="root" style="aspect-ratio: 16/9; --pos: 50%" x-data='ispaCompareSlider({ value: ${JSON.stringify(value)} })' x-bind:style="{ '--pos': pos + '%' }">
  <input type="range" min="0" max="100" step="1" value="50" hidden x-bind:hidden="false" aria-label="Comparison position" aria-valuetext="50%"
    x-bind:value="pos" x-bind:aria-valuetext="pos + '%'" x-on:input="set($event.target.value)">
</div>`
const root = (host: HTMLElement) => host.querySelector('#root') as HTMLElement
const range = (host: HTMLElement) => host.querySelector('input') as HTMLInputElement

describe('ispaCompareSlider', () => {
  it('starts at the given value, reveals the range and writes the position', async () => {
    const host = await mount(html(30))
    expect(root(host).style.getPropertyValue('--pos')).toBe('30%')
    expect(range(host).hidden).toBe(false)
    expect(range(host).getAttribute('aria-valuetext')).toBe('30%')
  })

  it('moving the range moves the divider', async () => {
    const host = await mount(html())
    range(host).value = '72'
    range(host).dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(root(host).style.getPropertyValue('--pos')).toBe('72%')
    expect(range(host).getAttribute('aria-valuetext')).toBe('72%')
  })

  it('clamps a value out of range and falls back to 50 for a non-number', async () => {
    expect(root(await mount(html(250))).style.getPropertyValue('--pos')).toBe('100%')
    document.body.innerHTML = ''
    expect(root(await mount(html(-4))).style.getPropertyValue('--pos')).toBe('0%')
    document.body.innerHTML = ''
    expect(root(await mount(html('abc'))).style.getPropertyValue('--pos')).toBe('50%')
    document.body.innerHTML = ''
    expect(root(await mount(html(null))).style.getPropertyValue('--pos')).toBe('50%')
  })

  it('keeps the position when the range gives something that is not a number', async () => {
    const host = await mount(html(40))
    range(host).dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(root(host).style.getPropertyValue('--pos')).toBe('40%')
  })
})
