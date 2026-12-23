import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaInputNumber } from '../src/input-number.ts'
import { flush, mount } from './alpine.ts'

Alpine.data('ispaInputNumber', ispaInputNumber)

afterEach(() => {
  document.body.innerHTML = ''
})

const markup = (config: string, text: string) => `
  <span x-data="ispaInputNumber(${config})">
    <input type="text" inputmode="decimal" role="spinbutton" name="quantity" value="${text}" />
    <span data-part="controls" hidden>
      <button type="button" data-part="up"></button>
      <button type="button" data-part="down"></button>
    </span>
  </span>`

const key = (input: HTMLInputElement, name: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init })
  input.dispatchEvent(event)
  return event
}

describe('ispaInputNumber', () => {
  it('input-number clamps to min/max and steps with arrow keys', async () => {
    const host = await mount(markup('{ value: 3, min: 1, max: 10 }', '3'))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector('input')!
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))

    // The steppers wait for Alpine: they are hidden in the server markup.
    expect(root.querySelector<HTMLElement>('[data-part="controls"]')!.hidden).toBe(false)

    input.focus()
    expect(key(input, 'ArrowUp').defaultPrevented).toBe(true)
    await flush()
    expect(input.value).toBe('4')
    expect(input.getAttribute('aria-valuenow')).toBe('4')
    key(input, 'ArrowDown')
    key(input, 'ArrowDown')
    expect(input.value).toBe('2')
    // Shift steps ten at a time and the minimum holds.
    key(input, 'ArrowDown', { shiftKey: true })
    expect(input.value).toBe('1')
    expect(root.querySelector<HTMLButtonElement>('[data-part="down"]')!.disabled).toBe(true)

    // Typed text past the limit is kept while typing and settled on leaving the field.
    input.value = '250'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(input.value).toBe('250')
    input.blur()
    await flush()
    expect(input.value).toBe('10')
    expect(root.querySelector<HTMLButtonElement>('[data-part="up"]')!.disabled).toBe(true)
    expect(changes.at(-1)).toBe(10)
    // Unreadable text goes back to the last number.
    input.focus()
    input.value = 'abc'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.blur()
    expect(input.value).toBe('10')
  })

  it('steps with the buttons, keeps decimals and leaves an empty field empty', async () => {
    const host = await mount(markup('{ value: 0.5, min: 0, max: 1, step: 0.05, precision: 2 }', '0.50'))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector('input')!
    const steps: unknown[] = []
    root.addEventListener('step', (e) => steps.push((e as CustomEvent).detail))

    root.querySelector<HTMLButtonElement>('[data-part="up"]')!.click()
    root.querySelector<HTMLButtonElement>('[data-part="up"]')!.click()
    await flush()
    expect(input.value).toBe('0.60')
    expect(steps.at(-1)).toMatchObject({ value: 0.6, type: 'up' })

    input.value = ''
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.focus()
    input.blur()
    expect(input.value).toBe('')
    // From empty, the first step lands on the minimum.
    key(input, 'ArrowUp')
    expect(input.value).toBe('0.00')
  })

  it('ignores the arrow keys when keyboard is off', async () => {
    const host = await mount(markup('{ value: 3, keyboard: false }', '3'))
    const input = host.querySelector('input')!
    expect(key(input, 'ArrowUp').defaultPrevented).toBe(false)
    expect(input.value).toBe('3')
  })

  it('the stepper look shows its buttons and disables them at the limits', async () => {
    const host = await mount(`
      <span x-data="ispaInputNumber({ value: 5, min: 1, max: 5 })">
        <button type="button" data-part="down" data-pending></button>
        <input type="text" role="spinbutton" value="5" />
        <button type="button" data-part="up" data-pending></button>
      </span>`)
    const root = host.firstElementChild as HTMLElement
    const up = root.querySelector<HTMLButtonElement>('[data-part="up"]')!
    const down = root.querySelector<HTMLButtonElement>('[data-part="down"]')!
    expect(up.hasAttribute('data-pending')).toBe(false)
    expect(down.hasAttribute('data-pending')).toBe(false)
    expect(up.disabled).toBe(true)
    expect(down.disabled).toBe(false)
    down.click()
    await flush()
    expect(root.querySelector('input')!.value).toBe('4')
    expect(up.disabled).toBe(false)
  })

  it('a value the page resets while the field has the focus replaces the text; typed text stays as typed', async () => {
    const host = await mount(markup('{ value: null, precision: 2 }', ''))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector('input')!
    input.focus()
    input.value = '5.004'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(input.value).toBe('5.004')
    const data = Alpine.$data(root) as unknown as { value: number | null }
    expect(data.value).toBe(5)
    data.value = null
    await flush()
    expect(input.value).toBe('')
    input.blur()
    expect(data.value).toBeNull()

    input.value = '0.0000001'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(data.value).toBe(0)
  })
})
