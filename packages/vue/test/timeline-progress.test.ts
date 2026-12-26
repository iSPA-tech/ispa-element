import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { ITimeline, ITimelineItem, IspaElement } from '../src/index.ts'

let frames: Array<() => void> = []
const runFrames = () => frames.splice(0).forEach((fn) => fn())

beforeEach(() => {
  frames = []
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => frames.push(fn))
  vi.stubGlobal('cancelAnimationFrame', () => {})
  Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: 3000, configurable: true })
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

// Four items whose dots (10px tall) sit at the given tops.
function make(attrs: string, tops = [95, 295, 495, 695], wrapper = '<div data-motion="expressive">%</div>') {
  const inner = `<ITimeline ${attrs}>${tops.map((_, i) => `<ITimelineItem color="green">Item ${i}</ITimelineItem>`).join('')}</ITimeline>`
  const w = mount({ components: { ITimeline, ITimelineItem }, template: wrapper.replace('%', inner) }, { attachTo: document.body, global: { plugins: [IspaElement] } })
  ;(w.element as HTMLElement).querySelectorAll<HTMLElement>('[data-part="dot"]').forEach((dot, i) => {
    dot.getBoundingClientRect = () => ({ top: tops[i]!, height: 10, bottom: 0, left: 0, right: 0, width: 10, x: 0, y: 0, toJSON: () => ({}) })
  })
  return w
}
const states = (w: ReturnType<typeof make>) => w.findAll('li').map((li) => li.attributes('data-state'))
const fills = (w: ReturnType<typeof make>) => w.findAll('[data-part="line-fill"]').map((el) => (el.element as HTMLElement).style.getPropertyValue('--fill'))
const flush = async () => {
  await nextTick()
  window.dispatchEvent(new Event('scroll'))
  runFrames()
  await nextTick()
}

describe('ITimeline without progress', () => {
  it('renders as before: no state, no fill, the item colour on the dot', () => {
    const w = make('', undefined, '%')
    expect(states(w)).toEqual([undefined, undefined, undefined, undefined])
    expect(w.findAll('[data-part="line-fill"]')).toHaveLength(0)
    for (const dot of w.findAll('[data-part="dot"]')) {
      expect(dot.classes()).toContain('bg-green-500')
      expect(dot.classes().join(' ')).not.toContain('data-[state')
    }
  })
})

describe('ITimeline progress', () => {
  it('is lit and full without the motion switch, so nothing is hidden', async () => {
    const w = make('progress', undefined, '%')
    await flush()
    expect(states(w)).toEqual(['lit', 'lit', 'lit', 'lit'])
    expect(w.findAll('[data-part="line-fill"]')).toHaveLength(4)
    expect(fills(w)).toEqual(['', '', '', ''])
    // The dots take the brand colour when lit, and the line fill is there to be full.
    const dot = w.get('[data-part="dot"]')
    expect(dot.classes()).toContain('[[data-state=lit]>&]:bg-primary-mark')
    expect(dot.classes()).not.toContain('bg-green-500')
    expect(w.get('[data-part="line-fill"]').classes()).toContain('[--fill:1]')
  })

  it('is lit and full under reduced motion, even with the switch', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), media: query }))
    const w = make('progress')
    await flush()
    expect(states(w)).toEqual(['lit', 'lit', 'lit', 'lit'])
    expect(fills(w)).toEqual(['', '', '', ''])
  })

  it('follows the scroll under the expressive switch', async () => {
    const w = make('progress')
    await flush()
    expect(states(w)).toEqual(['lit', 'lit', 'idle', 'idle'])
    expect(fills(w)).toEqual(['1', '0.5', '0', '0'])
    ;(w.element as HTMLElement).querySelectorAll<HTMLElement>('[data-part="dot"]').forEach((dot) => {
      const top = dot.getBoundingClientRect().top - 250
      dot.getBoundingClientRect = () => ({ top, height: 10, bottom: 0, left: 0, right: 0, width: 10, x: 0, y: 0, toJSON: () => ({}) })
    })
    await flush()
    expect(states(w)).toEqual(['lit', 'lit', 'lit', 'idle'])
  })

  it('goes back to lit and full when the switch is turned off', async () => {
    const w = make('progress')
    await flush()
    expect(states(w)).toEqual(['lit', 'lit', 'idle', 'idle'])
    document.querySelector('[data-motion]')!.removeAttribute('data-motion')
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
    expect(states(w)).toEqual(['lit', 'lit', 'lit', 'lit'])
  })

  it('does not break on a page that cannot scroll', async () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 400, configurable: true })
    const w = make('progress', [10, 20, 30, 40])
    await flush()
    expect(states(w)).toEqual(['lit', 'lit', 'lit', 'lit'])
    expect(fills(w).join('')).not.toContain('NaN')
  })

  it('stops listening when it is removed', async () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    const w = make('progress')
    await flush()
    w.unmount()
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function), { capture: true })
  })
})
