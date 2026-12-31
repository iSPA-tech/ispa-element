import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

// A browser that opens the page again puts values into the fields and sends no event. The whole of it is in packages/gate/src/browser-lifecycle.spec.ts.
const loading = () => Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'interactive' })
const show = async () => {
  window.dispatchEvent(new Event('pageshow'))
  await flush()
}
afterEach(() => {
  Reflect.deleteProperty(document, 'readyState')
  document.body.innerHTML = ''
})
const data = (el: Element) => Alpine.$data(el as HTMLElement) as Record<string, unknown>
const CONTROLS = `
  <span id="n" x-data="ispaInputNumber({ value: 1, max: 9 })"><input role="spinbutton" name="n" value="1"></span>
  <span id="s" x-data="ispaSlider({ value: 20 })"><input type="range" name="s" value="20"><b data-part="tooltip">20</b></span>
  <span id="t" x-data="ispaAutoComplete({ value: 'old' })"><input data-part="input" name="t" value="old"><button type="button" data-part="clear"></button></span>`
const put = (host: HTMLElement) => {
  for (const [name, value] of [['n', '7'], ['s', '21'], ['t', 'new']]) host.querySelector<HTMLInputElement>(`[name="${name}"]`)!.value = value!
}
const state = (host: HTMLElement) => [data(host.querySelector('#n')!).value, data(host.querySelector('#s')!).value, data(host.querySelector('#t')!).text]
const sent = (host: HTMLElement) => [...new FormData(host.querySelector('form')!).values()]

describe('a value that the browser put back', () => {
  it('is taken over, and a reset still gives the value of the markup', async () => {
    loading()
    const host = await mount(`<form>${CONTROLS}</form>`)
    put(host)
    await show()
    expect(state(host)).toEqual([7, 21, 'new'])
    expect(sent(host)).toEqual(['7', '21', 'new'])
    expect(host.querySelector('b')!.textContent).toBe('21')
    expect(host.querySelector<HTMLElement>('#s')!.style.getPropertyValue('--slider-pos')).toBe('21%')
    expect(host.querySelector('[name="n"]')!.getAttribute('aria-valuenow')).toBe('7')
    host.querySelector('form')!.reset()
    await flush()
    expect(state(host)).toEqual([1, 20, 'old'])
    expect(sent(host)).toEqual(['1', '20', 'old'])
  })

  it('is taken over when it was there before Alpine', async () => {
    const holder = document.createElement('div')
    holder.innerHTML = `<form>${CONTROLS}</form>`
    // The browser changes the value and not the attribute, which a string of markup cannot say.
    put(holder)
    const host = await mount('')
    host.append(holder)
    await flush()
    expect(state(host)).toEqual([7, 21, 'new'])
  })

  it('gives way to the value of `x-model`', async () => {
    loading()
    const host = await mount(`<form x-data="{ n: 5 }"><span id="n" x-data="ispaInputNumber()" x-modelable="value" x-model="n"><input role="spinbutton" name="n"></span></form>`)
    host.querySelector('input')!.value = '7'
    await show()
    expect([data(host.querySelector('form')!).n, sent(host)]).toEqual([5, ['5']])
  })

  it('leaves an unreadable text of a picker where it is, with its reason', async () => {
    loading()
    const host = await mount(`<form><span id="d" x-data="ispaDatePicker({ value: null, format: 'DD/MM/YYYY' })"><input data-part="input" name="d" value="soon"><div data-part="panel" role="dialog" hidden><div role="grid" data-part="grid"></div></div></span></form>`)
    await show()
    expect(host.querySelector<HTMLInputElement>('[data-part="input"]')!.value).toBe('soon')
  })

  it('gives way in a hidden input: the switch sends what it shows', async () => {
    loading()
    // Firefox and Safari write it before the scripts.
    const host = await mount(`<form><div x-data="ispaSwitch({ value: false })"><button type="button" role="switch" aria-checked="false"></button><input type="hidden" name="lent" value="1" data-part="input" data-on="1" data-off="0"></div></form>`)
    await show()
    expect([sent(host), host.querySelector('button')!.getAttribute('aria-checked')]).toEqual([['0'], 'false'])
  })

  it('locks the other boxes at the limit of a group', async () => {
    loading()
    const host = await mount(`<div x-data="ispaCheckboxGroup({ max: 2, text: 'Two at most' })">${'<input type="checkbox">'.repeat(3)}<p x-text="message"></p></div>`)
    const boxes = [...host.querySelectorAll('input')]
    boxes[0]!.checked = boxes[1]!.checked = true
    await show()
    expect(boxes[2]!.disabled).toBe(true)
    expect(host.querySelector('p')!.textContent).toBe('Two at most')
  })

  it('counts in the total of a plan table, and not in the plan of a price list', async () => {
    loading()
    const host = await mount(`
      <div id="c" data-locale="en-US" x-data="ispaPlanCompare({ seats: 1 })"><input type="number" value="1"><table><tr><td data-part="total" data-price="10" data-seat-price="5"></td></tr></table></div>
      <fieldset id="p" x-data="ispaPricingToggle({ plans: [{ monthly: 1, yearly: 1 }, { monthly: 2, yearly: 2 }] })">
        <label data-part="plan"><input type="radio" name="plan" value="0" checked x-model.number="plan"></label><label data-part="plan"><input type="radio" name="plan" value="1" x-model.number="plan"></label>
      </fieldset>`)
    host.querySelector<HTMLInputElement>('[type="number"]')!.value = '3'
    host.querySelector<HTMLInputElement>('[value="1"][type="radio"]')!.checked = true
    await show()
    expect(host.querySelector('[data-part="total"]')!.textContent).toBe('$25')
    expect([data(host.querySelector('#p')!).plan, host.querySelector<HTMLInputElement>('[type="radio"]:checked')!.value]).toEqual([0, '0'])
  })
})

describe('what is drawn beside a field', () => {
  it('follows a reset and a restore: the cells of a code, and the strength of a password', async () => {
    loading()
    const host = await mount(`<form>
      <div x-data="ispaOtp({ length: 2 })"><i data-part="cell"></i><i data-part="cell"></i><input name="otp" x-on:input="onInput($event)"></div>
      <input id="pw" type="password"><div id="meter" x-data="ispaPasswordStrength({ for: 'pw', levels: ['Weak', 'Fair', 'Good', 'Strong'] })"></div></form>`)
    const cells = () => [...host.querySelectorAll('i')].map((cell) => cell.textContent).join('')
    host.querySelector<HTMLInputElement>('[name="otp"]')!.value = '12'
    host.querySelector<HTMLInputElement>('#pw')!.value = 'Invented-1'
    await show()
    expect(cells()).toBe('12')
    expect(data(host.querySelector('#meter')!).level).toBeGreaterThan(0)
    host.querySelector('form')!.reset()
    await flush()
    expect(cells()).toBe('')
    expect(data(host.querySelector('#meter')!).level).toBe(0)
  })
})

describe('a field that the page takes away', () => {
  const NUMBER = '<span x-data="ispaInputNumber({ value: 1 })"><input role="spinbutton" name="n" value="1"></span>'
  it('sends nothing with `x-if` and comes back with its first value; `x-show` only hides it, and its value is still sent', async () => {
    const host = await mount(`<form x-data="{ on: true }"><template x-if="on">${NUMBER}</template><div x-show="on">${NUMBER.replace('name="n"', 'name="hidden"')}</div></form>`)
    for (const input of host.querySelectorAll('input')) {
      input.value = '7'
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const pairs = () => [...new FormData(host.querySelector('form')!)].map((pair) => pair.join('=')).sort()
    data(host.querySelector('form')!).on = false
    await flush()
    expect(pairs()).toEqual(['hidden=7'])
    data(host.querySelector('form')!).on = true
    await flush()
    expect(pairs()).toEqual(['hidden=7', 'n=1'])
  })
})

describe('a person who types while Alpine starts', () => {
  /** The field has the focus and `text` before Alpine; then `more` is typed after it. */
  const type = async (options: string, value: string, text: string, more: string, model = '') => {
    loading()
    const holder = document.createElement('div')
    holder.innerHTML = `<form x-data="{ n: ${value} }"><span x-data="ispaInputNumber(${options})" ${model}><input role="spinbutton" name="n" value="${value}"></span></form>`
    const host = await mount('')
    const input = holder.querySelector('input')!
    // Outside the document nothing can have the focus, and Alpine starts on what comes in.
    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => input })
    input.value = text
    host.append(holder)
    await flush()
    await show()
    const between = input.value
    input.value += more
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    const typed = input.value
    input.dispatchEvent(new Event('blur'))
    await flush()
    Reflect.deleteProperty(document, 'activeElement')
    return [between, typed, input.value]
  }
  it.each([
    ['{ value: 1 }', '1', '5.', '5', ['5.', '5.5', '5.5']],
    ['{ value: 20, min: 10 }', '20', '1', '5', ['1', '15', '15']],
    ['{ value: 1 }', '1', '-', '3', ['-', '-3', '-3']],
    ['{ value: 1, precision: 2 }', '1.00', '5', '0', ['5', '50', '50.00']],
  ])('keeps the text of %s', async (options, value, text, more, seen) => {
    expect(await type(options, value, text, more)).toEqual(seen)
  })
  it('also with `x-model`', async () => {
    expect(await type('{}', '1', '2', '5', 'x-modelable="value" x-model="n"')).toEqual(['2', '25', '25'])
  })
})

it('a number that the markup does not write stays the one of the options', async () => {
  loading()
  const host = await mount('<span id="n" x-data="ispaInputNumber({ value: 5 })"><input role="spinbutton"></span><span id="s" x-data="ispaSlider({ value: 20 })"><input type="range"></span>')
  await show()
  expect([data(host.querySelector('#n')!).value, data(host.querySelector('#s')!).value]).toEqual([5, 20])
})
