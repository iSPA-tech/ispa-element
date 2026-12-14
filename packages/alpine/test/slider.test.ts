import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaSlider } from '../src/slider.ts'
import { flush, mount } from './alpine.ts'

Alpine.data('ispaSlider', ispaSlider)

afterEach(() => {
  document.body.innerHTML = ''
})

const markup = (config: string, value: number, min = 0, max = 100, step = 1) => `
  <div x-data="ispaSlider(${config})" style="--slider-pos: ${((value - min) / (max - min)) * 100}%">
    <input type="range" name="volume" min="${min}" max="${max}" step="${step}" value="${value}" />
    <span data-part="tooltip" hidden>${value}</span>
  </div>`

const type = async (input: HTMLInputElement, value: string) => {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}

describe('ispaSlider', () => {
  it('slider bubble follows the value', async () => {
    const host = await mount(markup('{ value: 40, step: 10 }', 40, 0, 100, 10))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector('input')!
    const bubble = root.querySelector<HTMLElement>('[data-part="tooltip"]')!
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))

    // The bubble waits for Alpine: a stale number would be wrong, so the server markup hides it.
    expect(bubble.hidden).toBe(false)
    expect(bubble.textContent).toBe('40')
    await type(input, '70')
    expect(bubble.textContent).toBe('70')
    expect(root.style.getPropertyValue('--slider-pos')).toBe('70%')
    expect(changes).toEqual([70])
  })

  it('moves with the keys like the Vue slider, and reports the end of a change', async () => {
    const host = await mount(markup('{ value: 3, min: 1, max: 5 }', 3, 1, 5))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector('input')!
    const bubble = root.querySelector('[data-part="tooltip"]')!
    const finished: unknown[] = []
    root.addEventListener('after-change', (e) => finished.push((e as CustomEvent).detail))

    const press = (name: string) => input.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
    press('ArrowRight')
    expect(input.value).toBe('4')
    press('End')
    expect(input.value).toBe('5')
    press('Home')
    expect(input.value).toBe('1')
    expect(bubble.textContent).toBe('1')
    expect(root.style.getPropertyValue('--slider-pos')).toBe('0%')
    expect(finished).toEqual([4, 5, 1])

    // A pointer drag ends with the native change event.
    await type(input, '3')
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(finished.at(-1)).toBe(3)
  })

  it('marks the root while the pointer drags', async () => {
    const host = await mount(markup('{ value: 1, min: 0, max: 2 }', 1, 0, 2))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector('input')!
    input.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(root.hasAttribute('data-dragging')).toBe(true)
    input.dispatchEvent(new Event('pointerup', { bubbles: true }))
    expect(root.hasAttribute('data-dragging')).toBe(false)
  })
})
