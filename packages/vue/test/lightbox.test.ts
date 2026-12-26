import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { ILightbox, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

// jsdom has no modal dialogs: the two methods the component calls are stood in for.
beforeAll(() => {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal?: () => void; close?: () => void }
  proto.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  proto.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})
// Every open dialog holds a scroll lock until its component unmounts.
enableAutoUnmount(afterEach)
afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
})

const items = [
  { src: '/a-full.jpg', thumb: '/a.jpg', alt: 'Sunrise over the bay', caption: 'Sunrise', width: 400, height: 300 },
  { src: '/b-full.jpg', alt: 'A quiet street' },
  { src: '/c-full.jpg', thumb: '/c.jpg', alt: 'Market stall', caption: 'Market' },
]
const mountBox = (props: Record<string, unknown> = {}) =>
  mount(ILightbox, { props: { items, ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })
const thumbs = (w: ReturnType<typeof mountBox>) => w.findAll('[data-part="thumbnail"]')

describe('ILightbox', () => {
  it('thumbnails are links to the full image with their own alt text', () => {
    const w = mountBox()
    expect(thumbs(w)).toHaveLength(3)
    expect(thumbs(w)[0]!.attributes('href')).toBe('/a-full.jpg')
    expect(thumbs(w)[0]!.get('img').attributes('src')).toBe('/a.jpg')
    expect(thumbs(w)[0]!.get('img').attributes('alt')).toBe('Sunrise over the bay')
    expect(thumbs(w)[1]!.get('img').attributes('src')).toBe('/b-full.jpg')
    expect(thumbs(w)[0]!.get('img').attributes('loading')).toBe('lazy')
  })

  it('the full image src is absent until opened', async () => {
    const w = mountBox()
    expect(w.find('dialog img').exists()).toBe(false)
    await thumbs(w)[1]!.trigger('click')
    await flushPromises()
    expect(w.get('dialog img').attributes('src')).toBe('/b-full.jpg')
  })

  it('clicking a thumbnail opens the dialog at that index and prevents navigation', async () => {
    const w = mountBox()
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    thumbs(w)[2]!.element.dispatchEvent(click)
    await flushPromises()
    expect(click.defaultPrevented).toBe(true)
    expect(w.get('dialog').attributes('open')).toBeDefined()
    expect(w.get('dialog img').attributes('src')).toBe('/c-full.jpg')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([2])
    expect(w.emitted('open')).toBeTruthy()
  })

  it('ArrowRight and ArrowLeft wrap', async () => {
    const w = mountBox({ modelValue: 2 })
    await flushPromises()
    await w.get('dialog').trigger('keydown', { key: 'ArrowRight' })
    expect(w.get('dialog img').attributes('src')).toBe('/a-full.jpg')
    await w.get('dialog').trigger('keydown', { key: 'ArrowLeft' })
    expect(w.get('dialog img').attributes('src')).toBe('/c-full.jpg')
  })

  it('Escape closes and returns focus to the thumbnail', async () => {
    const w = mountBox()
    const first = thumbs(w)[1]!.element as HTMLElement
    first.focus()
    await thumbs(w)[1]!.trigger('click')
    await flushPromises()
    await w.get('dialog').trigger('cancel')
    await flushPromises()
    expect(w.get('dialog').attributes('open')).toBeUndefined()
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([null])
    expect(w.emitted('close')).toBeTruthy()
    expect(document.activeElement).toBe(first)
  })

  it('open twice quickly leaves scroll unlocked after close', async () => {
    const w = mountBox()
    await thumbs(w)[0]!.trigger('click')
    await thumbs(w)[1]!.trigger('click')
    await flushPromises()
    expect(document.body.style.overflow).toBe('hidden')
    await w.get('dialog').trigger('cancel')
    await flushPromises()
    expect(document.body.style.overflow).toBe('')
  })

  it('counter and caption render, and the dialog is named by the caption or the alt', async () => {
    const w = mountBox({ modelValue: 0 })
    await flushPromises()
    expect(w.get('[data-part="counter"]').text()).toBe('1 of 3')
    expect(w.get('[data-part="caption"]').text()).toBe('Sunrise')
    expect(w.get('dialog').attributes('aria-label')).toBe('Sunrise')
    await w.get('dialog').trigger('keydown', { key: 'ArrowRight' })
    expect(w.find('[data-part="caption"]').exists()).toBe(false)
    expect(w.get('dialog').attributes('aria-label')).toBe('A quiet street')
  })

  it('the zoom button and + and - toggle aria-pressed', async () => {
    const w = mountBox({ modelValue: 0 })
    await flushPromises()
    const zoom = w.get('[data-part="zoom"]')
    expect(zoom.attributes('aria-pressed')).toBe('false')
    await zoom.trigger('click')
    expect(zoom.attributes('aria-pressed')).toBe('true')
    await w.get('dialog').trigger('keydown', { key: '-' })
    expect(zoom.attributes('aria-pressed')).toBe('false')
    await w.get('dialog').trigger('keydown', { key: '+' })
    expect(zoom.attributes('aria-pressed')).toBe('true')
  })

  it('a swipe left goes to the next image', async () => {
    const w = mountBox({ modelValue: 0 })
    await flushPromises()
    const stage = w.get('[data-part="stage"]')
    await stage.trigger('pointerdown', { clientX: 300, clientY: 100 })
    await stage.trigger('pointerup', { clientX: 200, clientY: 104 })
    expect(w.get('dialog img').attributes('src')).toBe('/b-full.jpg')
  })

  it('no items renders an empty grid and no dialog, and one item has no previous or next', async () => {
    const empty = mountBox({ items: [] })
    expect(thumbs(empty)).toHaveLength(0)
    expect(empty.find('dialog').exists()).toBe(false)
    const one = mountBox({ items: [items[0]], modelValue: 0 })
    await flushPromises()
    expect(one.find('[data-part="previous"]').exists()).toBe(false)
    expect(one.find('[data-part="next"]').exists()).toBe(false)
  })

  it('an out-of-range modelValue opens nothing', async () => {
    const w = mountBox({ modelValue: 9 })
    await flushPromises()
    expect(w.find('dialog').exists()).toBe(false)
  })

  it('columns set the grid classes', () => {
    expect(mountBox({ columns: 4 }).get('[data-part="grid"]').classes().join(' ')).toContain('lg:grid-cols-4')
    expect(mountBox().get('[data-part="grid"]').classes().join(' ')).toContain('sm:grid-cols-3')
  })

  it('matches its contract', () => {
    expectContract(ILightbox, 'lightbox')
  })

  it('leaves a click with a modifier key to the link, and drops an address that runs code', async () => {
    const w = mountBox({ items: [items[0], { src: 'javascript:alert(1)', alt: 'Bad' }, { src: 'data:image/png;base64,AA', alt: 'Inline' }] })
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })
    // jsdom would try to follow the link.
    w.element.addEventListener('click', (event: Event) => {
      expect(event.defaultPrevented).toBe(false)
      event.preventDefault()
    })
    thumbs(w)[0]!.element.dispatchEvent(click)
    await flushPromises()
    expect(w.find('dialog').exists()).toBe(false)
    expect(thumbs(w)[1]!.attributes('href')).toBeUndefined()
    // A picture in the address keeps its link, so the keyboard reaches it.
    expect(thumbs(w)[2]!.attributes('href')).toBe('data:image/png;base64,AA')
  })

  it('a drag on a zoomed picture pans it and does not change it', async () => {
    const w = mountBox({ modelValue: 0 })
    await flushPromises()
    await w.get('[data-part="zoom"]').trigger('click')
    const stage = w.get('[data-part="stage"]')
    stage.element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300 }) as DOMRect
    const fire = (type: string, clientX: number) => stage.element.dispatchEvent(new MouseEvent(type, { clientX, clientY: 0, bubbles: true }))
    fire('pointerdown', 200)
    fire('pointermove', 100)
    fire('pointerup', 100)
    await flushPromises()
    const image = w.get('dialog img')
    expect(image.attributes('src')).toBe('/a-full.jpg')
    expect(image.attributes('style')).toContain('transform-origin: 75% 50%')
  })

  it('says that a picture could not be loaded', async () => {
    const w = mountBox({ modelValue: 0 })
    await flushPromises()
    expect(w.find('[data-part="spinner"]').exists()).toBe(true)
    await w.get('dialog img').trigger('error')
    expect(w.find('[data-part="spinner"]').exists()).toBe(false)
    expect(w.get('[data-part="error"]').text()).toBe('The picture could not be loaded')
  })
})
