import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

// The whole of it, over every control, is in packages/gate/src/data-integrity.spec.ts.
describe('a reset of the form', () => {
  const page = (attributes = '') => `
    <form ${attributes}>
      <div x-data="{ lent: true }"><div x-data="ispaSwitch({ value: false })" x-modelable="value" x-model="lent">
        <button type="button" role="switch" aria-checked="false"></button><input type="hidden" name="lent" value="0" data-part="input" data-on="1" data-off="0">
      </div></div>
    </form>`
  const sent = (host: HTMLElement) => new FormData(host.querySelector('form')!).get('lent')

  it('brings back the value the page gave, in the hidden input too', async () => {
    const host = await mount(page())
    expect(sent(host)).toBe('1')
    host.querySelector('button')!.click()
    await flush()
    expect(sent(host)).toBe('0')
    host.querySelector('form')!.reset()
    await flush()
    expect(sent(host)).toBe('1')
    expect(host.querySelector('button')!.getAttribute('aria-checked')).toBe('true')
  })

  it('leaves a switch that is loading: its value is being saved', async () => {
    const host = await mount(page())
    const button = host.querySelector('button')!
    button.click()
    await flush()
    button.setAttribute('aria-busy', 'true')
    host.querySelector('form')!.reset()
    await flush()
    expect([sent(host), button.getAttribute('aria-checked')]).toEqual(['0', 'false'])
    button.removeAttribute('aria-busy')
    host.querySelector('form')!.reset()
    await flush()
    expect([sent(host), button.getAttribute('aria-checked')]).toEqual(['1', 'true'])
  })

  it('leaves the value when the page prevents the reset, and when another form is reset', async () => {
    const host = await mount(page('x-data x-on:reset.prevent') + '<form id="other"></form>')
    host.querySelector('button')!.click()
    await flush()
    host.querySelector('form')!.reset()
    host.querySelector<HTMLFormElement>('#other')!.reset()
    await flush()
    expect(sent(host)).toBe('0')
  })

  // The markup has no value, or another one: what the page holds arrives through x-model.
  const PANEL = '<div data-part="panel" role="dialog" hidden><div role="grid" data-part="grid"></div><div data-part="hours"></div><div data-part="minutes"></div></div>'
  const held = (attributes = '') => `
    <div x-data="{ n: 5, s: 40, t: 'old', d: '2026-01-15', h: '09:00', p: 'b' }"><form ${attributes}>
      <span x-data="ispaInputNumber()" x-modelable="value" x-model="n"><input role="spinbutton" name="n"></span>
      <span x-data="ispaSlider({ value: 20 })" x-modelable="value" x-model="s"><input type="range" name="s" value="20"></span>
      <span x-data="ispaAutoComplete()" x-modelable="text" x-model="t"><input data-part="input" name="t"></span>
      <span x-data="ispaDatePicker({ picker: 'date', format: 'DD/MM/YYYY', valueFormat: 'YYYY-MM-DD' })" x-modelable="model" x-model="d"><input data-part="input" name="d">${PANEL}</span>
      <span x-data="ispaTimePicker({ format: 'HH:mm', valueFormat: 'HH:mm' })" x-modelable="model" x-model="h"><input data-part="input" name="h">${PANEL}</span>
      <span x-data="ispaSelect({ name: 'p' })" x-modelable="model" x-model="p"><input data-part="input"><span data-part="values"></span><div role="listbox" hidden><div role="option" data-value="a">A</div><div role="option" data-value="b">B</div></div></span>
    </form></div>`
  const all = (host: HTMLElement) => ({ sent: Object.fromEntries(new FormData(host.querySelector('form')!)), shown: ['d', 'h'].map((name) => host.querySelector<HTMLInputElement>(`[x-model="${name}"] [data-part="input"]`)!.value) })

  it.each(['nothing', 'one field', 'every field'])('shows and sends what x-model gave when %s was changed', async (changed) => {
    const host = await mount(held())
    const first = all(host)
    expect(first).toMatchObject({ sent: { n: '5', s: '40', t: 'old', d: '2026-01-15', h: '09:00' }, shown: ['15/01/2026', '09:00'] })
    const names = { nothing: [], 'one field': ['n'], 'every field': ['n', 's', 't', 'd', 'h'] }[changed]!
    for (const name of names) {
      const input = host.querySelector<HTMLInputElement>(`[x-model="${name}"] input:not([type="hidden"])`)!
      input.dispatchEvent(new Event('focus'))
      input.value = { n: '7', s: '60', t: 'new', d: '20/02/2026', h: '10:30' }[name]!
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new Event('blur'))
      await flush()
    }
    if (names.length) expect(all(host)).not.toEqual(first)
    host.querySelector('form')!.reset()
    await flush()
    expect(all(host)).toEqual(first)
  })

  it('keeps what the reset handler of the page wrote', async () => {
    const host = await mount(held(`x-on:reset="n = null; s = 0; t = ''; d = ''; h = ''; p = 'a'"`))
    host.querySelector('form')!.reset()
    await flush()
    expect(all(host)).toMatchObject({ sent: { n: '', s: '0', t: '' }, shown: ['', ''] })
    expect([all(host).sent.d || '', all(host).sent.h || '']).toEqual(['', ''])
    expect((Alpine.$data(host.querySelector('form')!) as { p: string }).p).toBe('a')
  })
})
