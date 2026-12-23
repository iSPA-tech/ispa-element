import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const PRESETS = ['#81300e', '#1d4ed8', '#9ca3af']
const html = (value = '#81300e') => `
<div id="root" x-data="ispaColorInput({ background: '#ffffff', strings: { contrast: 'Contrast {ratio}:1', pass: 'Passes AA', fail: 'Fails AA', invalid: 'Enter a color like #1a2b3c' } })">
  <input type="color" data-part="swatch" value="${value}" x-on:input="onSwatchInput()" x-on:change="onSwatchChange()">
  <span data-part="field"><input type="text" id="hex" value="${value}" x-on:input="onHexInput()" x-on:blur="onHexCommit()" x-on:keydown="onHexKey($event)"></span>
  <p data-part="error" hidden></p>
  <div role="radiogroup">${PRESETS.map((hex, i) => `<button type="button" role="radio" data-part="preset" data-hex="${hex}" aria-checked="${hex === value}" tabindex="${i === 0 ? 0 : -1}" x-on:click="pick('${hex}')" x-on:keydown="onPresetKey($event, ${i})"></button>`).join('')}</div>
  <p data-part="contrast"><span data-part="contrast-text"></span></p>
</div>`
const hex = () => document.getElementById('hex') as HTMLInputElement
const presets = () => [...document.querySelectorAll<HTMLElement>('[data-part="preset"]')]
const text = (selector: string) => document.querySelector(selector)!.textContent
const type = async (value: string, key?: 'blur' | 'Enter') => {
  hex().value = value
  hex().dispatchEvent(new Event('input', { bubbles: true }))
  if (key === 'blur') hex().dispatchEvent(new Event('blur'))
  if (key === 'Enter') hex().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  await flush()
}

describe('ispaColorInput', () => {
  it('normalises the typed colour on blur and on Enter and raises ispa-color-change', async () => {
    await mount(html())
    const seen: string[] = []
    document.getElementById('root')!.addEventListener('ispa-color-change', (e) => seen.push((e as CustomEvent).detail.value))
    await type('#ABC', 'blur')
    expect(hex().value).toBe('#aabbcc')
    expect((document.querySelector('[data-part="swatch"]') as HTMLInputElement).value).toBe('#aabbcc')
    await type(' #AbCdEf ', 'Enter')
    expect(hex().value).toBe('#abcdef')
    expect(seen).toEqual(['#aabbcc', '#abcdef'])
  })

  it('keeps the last valid colour and shows the message for a wrong one, then clears it when typing goes on', async () => {
    await mount(html())
    const seen: string[] = []
    document.getElementById('root')!.addEventListener('ispa-color-change', (e) => seen.push((e as CustomEvent).detail.value))
    await type('#12', 'blur')
    expect(hex().getAttribute('aria-invalid')).toBe('true')
    expect(text('[data-part="error"]')).toBe('Enter a color like #1a2b3c')
    expect((document.querySelector('[data-part="error"]') as HTMLElement).hidden).toBe(false)
    expect(hex().value).toBe('#12')
    expect(seen).toEqual([])
    await type('#123')
    expect(hex().hasAttribute('aria-invalid')).toBe(false)
    expect(text('[data-part="error"]')).toBe('')
    expect((document.querySelector('[data-part="error"]') as HTMLElement).hidden).toBe(true)
  })

  it('an empty box clears the colour, with no error', async () => {
    await mount(html())
    await type('', 'blur')
    expect(hex().hasAttribute('aria-invalid')).toBe(false)
    expect(text('[data-part="contrast-text"]')).toBe('')
    expect(presets().map((p) => p.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false'])
  })

  it('a preset click sets the colour, moves the checked state and the tab stop, and writes the contrast', async () => {
    await mount(html())
    expect(text('[data-part="contrast-text"]')).toBe('')
    presets()[2]!.click()
    await flush()
    expect(hex().value).toBe('#9ca3af')
    expect(presets().map((p) => p.getAttribute('aria-checked'))).toEqual(['false', 'false', 'true'])
    expect(presets().map((p) => p.tabIndex)).toEqual([-1, -1, 0])
    expect(text('[data-part="contrast-text"]')).toBe('Contrast 2.53:1 · Fails AA')
    expect((document.querySelector('[data-part="contrast"]') as HTMLElement).dataset.pass).toBe('false')
    presets()[0]!.click()
    await flush()
    expect(text('[data-part="contrast-text"]')).toBe('Contrast 8.88:1 · Passes AA')
    expect((document.querySelector('[data-part="contrast"]') as HTMLElement).dataset.pass).toBe('true')
  })

  it('the arrows, Home and End move through the presets, choose, and move the focus', async () => {
    await mount(html())
    presets()[0]!.focus()
    presets()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await flush()
    expect(hex().value).toBe('#1d4ed8')
    expect(document.activeElement).toBe(presets()[1])
    presets()[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    await flush()
    expect(hex().value).toBe('#9ca3af')
    presets()[2]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await flush()
    expect(hex().value).toBe('#81300e')
    presets()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    await flush()
    expect(hex().value).toBe('#9ca3af')
  })

  it('the swatch sets the colour and the hex box follows', async () => {
    await mount(html())
    const swatch = document.querySelector('[data-part="swatch"]') as HTMLInputElement
    swatch.value = '#102030'
    swatch.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(hex().value).toBe('#102030')
  })

  it('the hex box hears one change when the picker closes, not one for each step, and black counts from empty', async () => {
    await mount(html(''))
    const swatch = document.querySelector('[data-part="swatch"]') as HTMLInputElement
    let changes = 0
    hex().addEventListener('change', () => changes++)
    for (const color of ['#102030', '#112233']) {
      swatch.value = color
      swatch.dispatchEvent(new Event('input', { bubbles: true }))
    }
    expect(changes).toBe(0)
    swatch.dispatchEvent(new Event('change', { bubbles: true }))
    expect(changes).toBe(1)
    await type('', 'blur')
    swatch.dispatchEvent(new Event('change', { bubbles: true }))
    expect(hex().value).toBe('#000000')
  })
})
