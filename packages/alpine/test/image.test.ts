import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from './alpine.ts'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const html = '<div x-data="ispaImage()" data-state="loading"><div data-part="placeholder"></div><img src="/a.jpg" alt=""><div data-part="fallback" hidden>Image unavailable</div></div>'

describe('ispaImage', () => {
  it('starts as loading and becomes loaded on load', async () => {
    const host = await mount(html)
    const root = host.firstElementChild as HTMLElement
    expect(root.dataset.state).toBe('loading')
    host.querySelector('img')!.dispatchEvent(new Event('load'))
    expect(root.dataset.state).toBe('loaded')
  })

  it('shows the fallback and hides the picture on error', async () => {
    const host = await mount(html)
    host.querySelector('img')!.dispatchEvent(new Event('error'))
    expect((host.firstElementChild as HTMLElement).dataset.state).toBe('error')
    expect(host.querySelector<HTMLElement>('[data-part="fallback"]')!.hidden).toBe(false)
    expect(host.querySelector('img')!.classList.contains('invisible')).toBe(true)
    host.querySelector('img')!.dispatchEvent(new Event('load'))
    expect(host.querySelector('img')!.classList.contains('invisible')).toBe(false)
  })

  it('an image that finished before Alpine started is loaded', async () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(640)
    const host = await mount(html)
    expect((host.firstElementChild as HTMLElement).dataset.state).toBe('loaded')
  })
})
