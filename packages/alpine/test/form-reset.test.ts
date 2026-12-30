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

  it('leaves the value when the page prevents the reset, and when another form is reset', async () => {
    const host = await mount(page('x-data x-on:reset.prevent') + '<form id="other"></form>')
    host.querySelector('button')!.click()
    await flush()
    host.querySelector('form')!.reset()
    host.querySelector<HTMLFormElement>('#other')!.reset()
    await flush()
    expect(sent(host)).toBe('0')
  })
})
