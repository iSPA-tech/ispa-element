import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IReadMore, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => vi.unstubAllGlobals())

// jsdom has no layout: the test decides how tall the text is and when the box is resized.
let resize: () => void = () => {}
function layout(scrollHeight: number, clientHeight: number) {
  const state = { scrollHeight, clientHeight }
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { get: () => state.scrollHeight, configurable: true })
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { get: () => state.clientHeight, configurable: true })
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: () => void) {
        resize = cb
      }
      observe() {}
      disconnect() {}
    },
  )
  return state
}

const mountIt = async (props: Record<string, unknown> = {}) => {
  const w = mount(IReadMore, { props, slots: { default: 'A long text.' }, global: { plugins: [IspaElement] } })
  await nextTick()
  return w
}

describe('IReadMore', () => {
  it('cuts the text to `lines` and gives the button when the text is cut off', async () => {
    layout(200, 72)
    const w = await mountIt({ lines: 4 })
    const body = w.get('[data-part="body"]')
    expect(body.text()).toBe('A long text.')
    expect(body.attributes('style')).toContain('--lines: 4')
    expect(body.classes()).toContain('line-clamp-[var(--lines)]')
    expect(body.classes()).toContain('overflow-hidden')
    const button = w.get('button')
    expect(button.text()).toBe('Read more')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(button.attributes('aria-controls')).toBe(body.attributes('id'))
  })

  it('has no button when the text fits in `lines`', async () => {
    layout(72, 72)
    const w = await mountIt()
    expect(w.find('button').exists()).toBe(false)
    expect(w.get('[data-part="body"]').classes()).toContain('line-clamp-[var(--lines)]')
    expect(w.get('[data-part="row"]').attributes('data-measured')).toBe('true')
  })

  it('opens and closes, keeps the focus on the button and changes its words', async () => {
    layout(200, 72)
    const w = await mountIt()
    const button = w.get('button')
    await button.trigger('click')
    expect(w.attributes('data-state')).toBe('expanded')
    expect(w.get('[data-part="body"]').classes()).toContain('line-clamp-none')
    expect(w.get('button').attributes('aria-expanded')).toBe('true')
    expect(w.get('button').text()).toBe('Show less')
    expect(w.get('button').element).toBe(button.element)
    await w.get('button').trigger('click')
    expect(w.attributes('data-state')).toBe('collapsed')
    expect(w.get('button').text()).toBe('Read more')
  })

  it('keeps the button while open even though the open text is not cut off', async () => {
    const state = layout(200, 72)
    const w = await mountIt()
    await w.get('button').trigger('click')
    state.clientHeight = 200
    resize()
    await nextTick()
    expect(w.find('button').exists()).toBe(true)
  })

  it('adds the button when a resize or a late font makes the text longer, and removes it when it fits again', async () => {
    const state = layout(72, 72)
    const w = await mountIt()
    expect(w.find('button').exists()).toBe(false)
    state.scrollHeight = 180
    resize()
    await nextTick()
    expect(w.find('button').exists()).toBe(true)
    state.scrollHeight = 72
    resize()
    await nextTick()
    expect(w.find('button').exists()).toBe(false)
  })

  it('measures again after closing, so a window that grew while open removes the button', async () => {
    const state = layout(200, 72)
    const w = await mountIt()
    await w.get('button').trigger('click')
    state.scrollHeight = 72
    await w.get('button').trigger('click')
    await nextTick()
    expect(w.find('button').exists()).toBe(false)
  })

  it('uses the labels the page gives', async () => {
    layout(200, 72)
    const w = await mountIt({ moreLabel: 'Xem thêm', lessLabel: 'Thu gọn' })
    expect(w.get('button').text()).toBe('Xem thêm')
    await w.get('button').trigger('click')
    expect(w.get('button').text()).toBe('Thu gọn')
  })

  it('reserves the button row until the text is measured', async () => {
    layout(200, 72)
    const w = mount(IReadMore, { slots: { default: 'Text' }, global: { plugins: [IspaElement] } })
    expect(w.get('[data-part="row"]').attributes('data-measured')).toBe('false')
    expect(w.get('[data-part="row"]').classes()).toContain('data-[measured=false]:min-h-9')
    await nextTick()
    expect(w.get('[data-part="row"]').attributes('data-measured')).toBe('true')
  })

  it('matches its contract', () => {
    expectContract(IReadMore, 'read-more')
  })
})

describe('IReadMore focus', () => {
  it('opens when the focus goes to a link below the cut', async () => {
    layout(200, 60)
    const w = mount(IReadMore, { slots: { default: '<a href="#a">shown</a><a href="#b">hidden</a>' }, attachTo: document.body, global: { plugins: [IspaElement] } })
    await nextTick()
    const rect = (bottom: number) => () => ({ bottom }) as DOMRect
    const [shown, hidden] = w.findAll('a')
    w.get('[data-part="body"]').element.getBoundingClientRect = rect(60)
    shown!.element.getBoundingClientRect = rect(20)
    hidden!.element.getBoundingClientRect = rect(120)
    await shown!.trigger('focusin')
    expect(w.attributes('data-state')).toBe('collapsed')
    await hidden!.trigger('focusin')
    expect(w.attributes('data-state')).toBe('expanded')
    w.unmount()
  })
})
