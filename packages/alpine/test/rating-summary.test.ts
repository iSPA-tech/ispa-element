import { afterEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = (value: number | null = null) =>
  `<div x-data="ispaRatingSummary({ value: ${value} })">${[5, 4, 3]
    .map((n) => `<button type="button" data-star="${n}" aria-pressed="${value === n}" x-on:click="pick(${n})" x-bind:aria-pressed="String(selected === ${n})">${n}</button>`)
    .join('')}</div>`

describe('ispaRatingSummary', () => {
  it('pressing a row selects it and raises ispa-rating-filter', async () => {
    const host = await mount(html())
    const seen = vi.fn()
    host.firstElementChild!.addEventListener('ispa-rating-filter', (e) => seen((e as CustomEvent).detail))
    ;(host.querySelector('[data-star="4"]') as HTMLElement).click()
    await flush()
    expect(host.querySelector('[data-star="4"]')!.getAttribute('aria-pressed')).toBe('true')
    expect(host.querySelector('[data-star="5"]')!.getAttribute('aria-pressed')).toBe('false')
    expect(seen).toHaveBeenCalledWith({ value: 4 })
  })

  it('pressing the active row clears it', async () => {
    const host = await mount(html(4))
    const seen = vi.fn()
    host.firstElementChild!.addEventListener('ispa-rating-filter', (e) => seen((e as CustomEvent).detail))
    expect(host.querySelector('[data-star="4"]')!.getAttribute('aria-pressed')).toBe('true')
    ;(host.querySelector('[data-star="4"]') as HTMLElement).click()
    await flush()
    expect(host.querySelector('[data-star="4"]')!.getAttribute('aria-pressed')).toBe('false')
    expect(seen).toHaveBeenCalledWith({ value: null })
  })

  it('moving to another row replaces the filter', async () => {
    const host = await mount(html(4))
    ;(host.querySelector('[data-star="3"]') as HTMLElement).click()
    await flush()
    expect(host.querySelector('[data-star="3"]')!.getAttribute('aria-pressed')).toBe('true')
    expect(host.querySelector('[data-star="4"]')!.getAttribute('aria-pressed')).toBe('false')
  })
})
