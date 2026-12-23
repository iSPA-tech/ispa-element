import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IImage, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountImage = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  mount(IImage, { props: { src: '/a.jpg', alt: 'A lake', width: 640, height: 360, ...props }, slots, global: { plugins: [IspaElement] } })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('IImage', () => {
  it('is lazy and async by default', () => {
    const img = mountImage().get('img')
    expect(img.attributes('loading')).toBe('lazy')
    expect(img.attributes('decoding')).toBe('async')
    expect(img.attributes('fetchpriority')).toBeUndefined()
  })

  it('priority loads eager with high fetch priority and no placeholder', () => {
    const w = mountImage({ priority: true })
    expect(w.get('img').attributes('loading')).toBe('eager')
    expect(w.get('img').attributes('fetchpriority')).toBe('high')
    expect(w.find('[data-part="placeholder"]').exists()).toBe(false)
  })

  it('never hides the picture itself', () => {
    expect(mountImage().get('img').classes()).not.toContain('opacity-0')
  })

  it('reserves space from width and height, and ratio wins', () => {
    expect(mountImage().element.getAttribute('style')).toContain('aspect-ratio: 640 / 360')
    expect(mountImage({ ratio: '16/9' }).element.getAttribute('style')).toContain('aspect-ratio: 16/9')
    expect(mountImage().get('img').attributes('width')).toBe('640')
  })

  it('warns in development when there is no size', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mountImage({ width: undefined, height: undefined })
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('width and height, or ratio'))
    warn.mockClear()
    mountImage({ width: undefined, height: undefined, ratio: '4/3' })
    expect(warn).not.toHaveBeenCalled()
  })

  it('passes srcset and sizes through', () => {
    const img = mountImage({ srcset: '/a-1x.jpg 1x, /a-2x.jpg 2x', sizes: '(min-width: 640px) 50vw, 100vw' }).get('img')
    expect(img.attributes('srcset')).toContain('/a-2x.jpg 2x')
    expect(img.attributes('sizes')).toContain('50vw')
  })

  it('keeps alt, including the empty decorative alt, and adds no role', () => {
    expect(mountImage({ alt: '' }).get('img').attributes('alt')).toBe('')
    expect(mountImage().get('img').attributes('role')).toBeUndefined()
  })

  it('placeholder variants', () => {
    expect(mountImage({ placeholder: 'none' }).find('[data-part="placeholder"]').exists()).toBe(false)
    expect(mountImage().find('[data-part="placeholder"]').exists()).toBe(true)
    const blur = mountImage({ placeholder: 'blur', blur: 'data:image/gif;base64,R0lGOD' }).get('[data-part="placeholder"]')
    expect(blur.attributes('style')).toContain('data:image/gif;base64,R0lGOD')
  })

  it('moves to loaded, emits load, and fades the placeholder out', async () => {
    const w = mountImage()
    expect(w.attributes('data-state')).toBe('loading')
    await w.get('img').trigger('load')
    expect(w.attributes('data-state')).toBe('loaded')
    expect(w.emitted('load')).toHaveLength(1)
    expect(w.get('[data-part="placeholder"]').classes()).toContain('group-data-[state=loaded]:opacity-0')
  })

  it('shows the fallback text or slot on error and emits error', async () => {
    const w = mountImage()
    await w.get('img').trigger('error')
    expect(w.attributes('data-state')).toBe('error')
    expect(w.get('[data-part="fallback"]').text()).toBe('Image unavailable')
    expect(w.emitted('error')).toHaveLength(1)
    const custom = mountImage({}, { fallback: '<b>Ảnh lỗi</b>' })
    await custom.get('img').trigger('error')
    expect(custom.get('[data-part="fallback"] b').text()).toBe('Ảnh lỗi')
  })

  it('an image that finished before mount starts as loaded', async () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(640)
    const w = mountImage()
    await w.vm.$nextTick()
    expect(w.attributes('data-state')).toBe('loaded')
  })

  it('image matches its contract', () => {
    expectContract(IImage, 'image')
  })

  it('asks for a new src after a failure, without taking the picture out of the layout', async () => {
    const w = mountImage()
    await w.get('img').trigger('error')
    expect(w.get('img').classes()).toContain('invisible')
    expect(w.get('img').classes()).not.toContain('hidden')
    await w.setProps({ src: '/b.jpg' })
    expect(w.element.getAttribute('data-state')).toBe('loading')
    expect(w.get('img').classes()).not.toContain('invisible')
  })

  it('a decorative picture that fails leaves an unnamed, silent box', async () => {
    const w = mountImage({ alt: '' })
    await w.get('img').trigger('error')
    const fallback = w.get('[data-part="fallback"]')
    expect(fallback.attributes('role')).toBeUndefined()
    expect(fallback.attributes('aria-hidden')).toBe('true')
    expect(fallback.text()).toBe('')
  })

  it('drops a ratio that is not one, and a blur that is not an image data URI', () => {
    expect(mountImage({ ratio: '1/1; position: fixed' }).element.getAttribute('style')).toContain('aspect-ratio: 640 / 360')
    expect(mountImage({ placeholder: 'blur', blur: "/x.jpg') ; color: red" }).get('[data-part="placeholder"]').attributes('style')).toBeUndefined()
  })
})
