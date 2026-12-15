import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from './alpine.ts'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const html = (extra = '') => `<h1 x-data="ispaTextEffect({ interval: 1000 })" data-words='["alive","calm","fast"]' ${extra}>Sites that feel <span data-part="rotating-word" aria-hidden="true">alive</span><span class="sr-only" data-part="list">alive, calm, fast</span><button type="button" hidden aria-pressed="false" @click="toggle()" data-part="control"><svg><path data-icon="pause"></path><path data-icon="play" hidden></path></svg></button></h1>`

describe('ispaTextEffect', () => {
  it('shows the pause button and rotates the keyword', async () => {
    const host = await mount(html())
    vi.useFakeTimers()
    // Alpine already started with real timers; restart the rotator under fake ones through a pause cycle.
    const button = host.querySelector('button')!
    expect(button.hidden).toBe(false)
    button.click()
    button.click()
    await vi.advanceTimersByTimeAsync(1000)
    expect(host.querySelector('[data-part="rotating-word"]')!.textContent).toBe('calm')
    await vi.advanceTimersByTimeAsync(1000)
    expect(host.querySelector('[data-part="rotating-word"]')!.textContent).toBe('fast')
  })

  it('the button pauses and resumes, and reports it with aria-pressed', async () => {
    const host = await mount(html())
    vi.useFakeTimers()
    const button = host.querySelector('button')!
    button.click()
    await vi.advanceTimersByTimeAsync(10)
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(host.querySelector('[data-icon="play"]')!.hasAttribute('hidden')).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    expect(host.querySelector('[data-part="rotating-word"]')!.textContent).toBe('alive')
    button.click()
    await vi.advanceTimersByTimeAsync(10)
    expect(button.getAttribute('aria-pressed')).toBe('false')
  })

  it('does not rotate under reduced motion and keeps the button hidden', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q }))
    const host = await mount(html())
    expect(host.querySelector('button')!.hidden).toBe(true)
    vi.useFakeTimers()
    await vi.advanceTimersByTimeAsync(5000)
    expect(host.querySelector('[data-part="rotating-word"]')!.textContent).toBe('alive')
  })
})
