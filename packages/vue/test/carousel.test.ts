import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ICarousel, ICarouselItem, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const scrollTo = vi.fn()
beforeEach(() => {
  scrollTo.mockReset()
  ;(HTMLElement.prototype as unknown as { scrollTo: unknown }).scrollTo = scrollTo
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const slides = (n: number) => () => Array.from({ length: n }, (_, i) => h(ICarouselItem, null, () => `Slide content ${i + 1}`))
// The slide count is read from the DOM after mount, so the controls appear on the next tick.
async function mountCarousel(n = 3, props: Record<string, unknown> = {}) {
  const w = mount(ICarousel, { props: { label: 'Gallery', ...props }, slots: { default: slides(n) }, attachTo: document.body, global: { plugins: [IspaElement] } })
  await nextTick()
  return w
}

describe('ICarousel', () => {
  it('renders N slides with group role and "Slide n of N" names', async () => {
    const w = await mountCarousel(3)
    const items = w.findAll('[aria-roledescription="slide"]')
    expect(items).toHaveLength(3)
    expect(items.map((i) => i.attributes('aria-label'))).toEqual(['Slide 1 of 3', 'Slide 2 of 3', 'Slide 3 of 3'])
    expect(items.every((i) => i.attributes('role') === 'group')).toBe(true)
    const root = w.get('[aria-roledescription="carousel"]')
    expect(root.attributes('role')).toBe('region')
    expect(root.attributes('aria-label')).toBe('Gallery')
  })

  it('0 items renders no arrows, dots or pause control and no error', async () => {
    const w = await mountCarousel(0, { autoplay: true })
    expect(w.findAll('button')).toHaveLength(0)
  })

  it('1 item renders no controls', async () => {
    const w = await mountCarousel(1, { autoplay: true })
    expect(w.findAll('button')).toHaveLength(0)
    expect(w.findAll('[aria-roledescription="slide"]')).toHaveLength(1)
  })

  it('arrows move and emit update:modelValue and change', async () => {
    const w = await mountCarousel(3, { loop: false })
    await w.get('button[aria-label="Next slide"]').trigger('click')
    expect(scrollTo).toHaveBeenCalled()
    expect(w.emitted('update:modelValue')?.[0]).toEqual([1])
    expect(w.emitted('change')?.[0]).toEqual([1])
    await w.get('button[aria-label="Previous slide"]').trigger('click')
    expect(w.emitted('update:modelValue')?.[1]).toEqual([0])
  })

  it('the previous arrow is disabled on the first slide and the next on the last without loop', async () => {
    const w = await mountCarousel(2, { loop: false })
    expect(w.get('button[aria-label="Previous slide"]').attributes('disabled')).toBeDefined()
    await w.get('button[aria-label="Next slide"]').trigger('click')
    expect(w.get('button[aria-label="Next slide"]').attributes('disabled')).toBeDefined()
  })

  it('ArrowRight, End, ArrowLeft and Home on the viewport move', async () => {
    const w = await mountCarousel(3)
    const viewport = w.get('[data-part="viewport"]')
    expect(viewport.attributes('tabindex')).toBe('0')
    await viewport.trigger('keydown', { key: 'ArrowRight' })
    expect(w.emitted('change')?.at(-1)).toEqual([1])
    await viewport.trigger('keydown', { key: 'End' })
    expect(w.emitted('change')?.at(-1)).toEqual([2])
    await viewport.trigger('keydown', { key: 'ArrowLeft' })
    expect(w.emitted('change')?.at(-1)).toEqual([1])
    await viewport.trigger('keydown', { key: 'Home' })
    expect(w.emitted('change')?.at(-1)).toEqual([0])
  })

  it('dots reflect the active slide with aria-current and go to a slide when pressed', async () => {
    const w = await mountCarousel(3)
    const dots = () => w.findAll('[data-part="dot"]')
    expect(dots()).toHaveLength(3)
    expect(dots()[0]!.attributes('aria-current')).toBe('true')
    expect(dots()[1]!.attributes('aria-current')).toBeUndefined()
    expect(dots()[2]!.attributes('aria-label')).toBe('Go to slide 3')
    await dots()[2]!.trigger('click')
    expect(dots()[2]!.attributes('aria-current')).toBe('true')
    expect(w.emitted('change')?.at(-1)).toEqual([2])
  })

  it('arrows and dots can be switched off', async () => {
    const w = await mountCarousel(3, { arrows: false, dots: false })
    expect(w.findAll('button')).toHaveLength(0)
  })

  it('autoplay true renders a pause button that toggles its name, false renders none', async () => {
    expect((await mountCarousel(3)).find('[data-part="pause"]').exists()).toBe(false)
    const w = await mountCarousel(3, { autoplay: true })
    const button = w.get('[data-part="pause"]')
    expect(button.attributes('aria-label')).toBe('Pause autoplay')
    expect(button.attributes('aria-pressed')).toBeUndefined()
    await button.trigger('click')
    expect(button.attributes('aria-label')).toBe('Start autoplay')
    expect(button.attributes('aria-pressed')).toBeUndefined()
  })

  it('autoplay advances at the interval', async () => {
    vi.useFakeTimers()
    const w = await mountCarousel(3, { autoplay: true, interval: 1000 })
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.emitted('change')?.[0]).toEqual([1])
  })

  it('loop with 2 items wraps and keeps focus on the viewport', async () => {
    const w = await mountCarousel(2, { loop: true })
    const viewport = w.get('[data-part="viewport"]')
    ;(viewport.element as HTMLElement).focus()
    await viewport.trigger('keydown', { key: 'ArrowRight' })
    await viewport.trigger('keydown', { key: 'ArrowRight' })
    expect(w.emitted('change')?.at(-1)).toEqual([0])
    expect(document.activeElement).toBe(viewport.element)
  })

  it('an external modelValue scrolls to that slide', async () => {
    const w = await mountCarousel(3, { modelValue: 0 })
    await w.setProps({ modelValue: 2 })
    expect(scrollTo).toHaveBeenCalled()
    expect(w.findAll('[data-part="dot"]')[2]!.attributes('aria-current')).toBe('true')
  })

  it('perView sets the slide width classes and aspect sets the ratio', async () => {
    expect((await mountCarousel(3)).get('[data-part="viewport"]').classes().join(' ')).toContain('[&>*]:basis-full')
    const three = await mountCarousel(3, { perView: 3, aspect: '16/9' })
    const classes = three.get('[data-part="viewport"]').classes().join(' ')
    expect(classes).toContain('lg:[&>*]:basis-1/3')
    expect(classes).toContain('sm:[&>*]:basis-1/2')
    expect(three.get('[data-part="viewport"]').attributes('style')).toContain('--carousel-aspect: 16/9')
  })

  it('the strip is polite while still and silent while autoplay runs', async () => {
    expect((await mountCarousel(3)).get('[data-part="status"]').attributes('aria-live')).toBe('polite')
    expect((await mountCarousel(3, { autoplay: true })).get('[data-part="status"]').attributes('aria-live')).toBe('off')
  })

  it('scrolls to the first modelValue at once, without an event', async () => {
    const w = await mountCarousel(4, { modelValue: 2 })
    expect(scrollTo.mock.calls.at(-1)?.[0]).toMatchObject({ behavior: 'instant' })
    expect(w.findAll('[data-part="dot"]')[2]!.attributes('aria-current')).toBe('true')
    expect(w.emitted('change')).toBeUndefined()
  })

  it('leaves the keys of a control inside a slide alone', async () => {
    const w = mount(ICarousel, { slots: { default: () => [h(ICarouselItem, null, () => h('input')), h(ICarouselItem, null, () => 'two')] }, attachTo: document.body, global: { plugins: [IspaElement] } })
    await nextTick()
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    w.get('input').element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('keeps the visitor pause when a prop rebuilds it, and says a change politely', async () => {
    const w = await mountCarousel(3, { autoplay: true })
    await w.get('[data-part="pause"]').trigger('click')
    await w.setProps({ interval: 2000 })
    expect(w.get('[data-part="pause"]').attributes('aria-label')).toBe('Start autoplay')
    await w.get('button[aria-label="Next slide"]').trigger('click')
    expect(w.get('[data-part="status"]').text()).toBe('Slide 2 of 3')
  })

  it('matches its contract', async () => {
    expectContract(ICarousel, 'carousel')
    expectContract(ICarouselItem, 'carousel-item')
  })

  it('puts the arrows in the dots row over text slides, and on the picture over image slides', async () => {
    const text = await mountCarousel(3)
    expect(text.find('[data-part="controls"] [data-part="next"]').exists()).toBe(true)
    const pictures = mount(ICarousel, { slots: { default: () => [1, 2].map((i) => h(ICarouselItem, null, () => h('img', { src: `/${i}.jpg`, alt: '' }))) }, attachTo: document.body, global: { plugins: [IspaElement] } })
    await nextTick()
    expect(pictures.find('[data-part="next"]').exists()).toBe(true)
    expect(pictures.find('[data-part="controls"] [data-part="next"]').exists()).toBe(false)
  })

  it('the pause button does not hold autoplay by having the focus or the pointer', async () => {
    vi.useFakeTimers()
    const w = await mountCarousel(3, { autoplay: true, interval: 1000 })
    const button = w.get('[data-part="pause"]')
    await button.trigger('click')
    await button.trigger('click')
    ;(button.element as HTMLElement).focus()
    w.element.dispatchEvent(new MouseEvent('mouseenter'))
    const matches = vi.spyOn(w.element, 'querySelector')
    matches.mockImplementation(((selector: string) => (selector.endsWith(':hover') ? button.element : null)) as never)
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.emitted('change')?.[0]).toEqual([1])
    // Focus on another control still holds it.
    ;(w.get('[data-part="dot"]').element as HTMLElement).focus()
    matches.mockRestore()
    await vi.advanceTimersByTimeAsync(2000)
    expect(w.emitted('change')).toHaveLength(1)
  })
})
