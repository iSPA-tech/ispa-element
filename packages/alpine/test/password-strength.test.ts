import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const rule = (id: string) => `<li data-rule="${id}" data-met="false" x-bind:data-met="String(isMet('${id}'))"></li>`
const html = (extra = '') => `
<input id="pw" type="password" value="${extra}">
<div id="meter" data-level="0" x-data="ispaPasswordStrength({ for: 'pw', minLength: 8, levels: ['Weak', 'Fair', 'Good', 'Strong'] })" x-bind:data-level="level">
  <span data-part="level" aria-live="polite" x-text="word"></span>
  <span data-part="fill" data-tone="off" x-bind:data-tone="tone(1)"></span>
  <span data-part="fill" data-tone="off" x-bind:data-tone="tone(2)"></span>
  <span data-part="fill" data-tone="off" x-bind:data-tone="tone(3)"></span>
  <span data-part="fill" data-tone="off" x-bind:data-tone="tone(4)"></span>
  <ul>${['length', 'lower', 'upper', 'number', 'symbol'].map(rule).join('')}</ul>
</div>`
const type = async (value: string) => {
  const input = document.getElementById('pw') as HTMLInputElement
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}
const tones = (host: HTMLElement) => [...host.querySelectorAll('[data-part="fill"]')].map((el) => (el as HTMLElement).dataset.tone)
const word = (host: HTMLElement) => host.querySelector('[data-part="level"]')!.textContent

describe('ispaPasswordStrength', () => {
  it('starts empty: no level word and four empty segments', async () => {
    const host = await mount(html())
    expect(word(host)).toBe('')
    expect(host.querySelector('#meter')!.getAttribute('data-level')).toBe('0')
    expect(tones(host)).toEqual(['off', 'off', 'off', 'off'])
  })

  it('follows what is typed, level word and segments', async () => {
    const host = await mount(html())
    await type('aaaaaaaa')
    expect(word(host)).toBe('Weak')
    expect(tones(host)).toEqual(['danger', 'off', 'off', 'off'])
    await type('Aaaaaaaa')
    expect(word(host)).toBe('Fair')
    expect(tones(host)).toEqual(['warning', 'warning', 'off', 'off'])
    await type('Aaaaaaa1')
    expect(word(host)).toBe('Good')
    await type('Aaaaaa1!')
    expect(word(host)).toBe('Strong')
    expect(tones(host)).toEqual(['success', 'success', 'success', 'success'])
    await type('')
    expect(word(host)).toBe('')
    expect(tones(host)).toEqual(['off', 'off', 'off', 'off'])
  })

  it('marks every rule met or not met', async () => {
    const host = await mount(html())
    await type('Mậtkhẩu1!')
    const met = [...host.querySelectorAll('[data-rule]')].map((el) => el.getAttribute('data-met'))
    expect(met).toEqual(['true', 'true', 'true', 'true', 'true'])
    await type('a')
    expect([...host.querySelectorAll('[data-rule]')].map((el) => el.getAttribute('data-met'))).toEqual(['false', 'true', 'false', 'false', 'false'])
  })

  it('reads the value the input already has', async () => {
    const host = await mount(html('Aaaaaa1!'))
    expect(word(host)).toBe('Strong')
  })

  it('judges the value option when there is no input to follow', async () => {
    const host = await mount(`<div x-data="ispaPasswordStrength({ value: 'Aaaaaa1!', levels: ['Weak', 'Fair', 'Good', 'Strong'] })"><span data-part="level" x-text="word"></span></div>`)
    expect(word(host)).toBe('Strong')
  })

  it('a value of only spaces does not crash', async () => {
    const host = await mount(html())
    await type('          ')
    expect(word(host)).toBe('Weak')
  })

  it('does not crash when the input is missing, and stops listening when removed', async () => {
    const host = await mount(`<div x-data="ispaPasswordStrength({ for: 'nope', levels: ['a','b','c','d'] })"><span data-part="level" x-text="word"></span></div>`)
    expect(word(host)).toBe('')
    const second = await mount(html())
    const input = document.getElementById('pw') as HTMLInputElement
    const level = second.querySelector('#meter') as HTMLElement
    second.remove()
    await flush()
    input.value = 'Aaaaaa1!'
    input.dispatchEvent(new Event('input'))
    await flush()
    expect(level.getAttribute('data-level')).toBe('0')
  })
})
