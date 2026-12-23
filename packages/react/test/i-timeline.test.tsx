import { cleanup, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ITimeline, ITimelineItem } from '../src'

let tops: number[] = []
beforeEach(() => {
  vi.stubGlobal('innerHeight', 800)
  vi.stubGlobal('scrollY', 0)
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: 3000, configurable: true })
  tops = [95, 295, 495, 695]
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const i = this.dataset.part === 'dot' ? [...document.querySelectorAll('[data-part="dot"]')].indexOf(this) : -1
    return { top: tops[i] ?? 0, height: 10, bottom: 0, left: 0, right: 0, width: 10, x: 0, y: 0, toJSON: () => ({}) }
  })
})
afterEach(() => {
  cleanup()
  document.documentElement.removeAttribute('data-motion')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const item = (text: string) => screen.getByText(text).closest('li')!
const states = () => screen.getAllByRole('listitem').map((li) => li.dataset.state)
const fills = () => [...document.querySelectorAll<HTMLElement>('[data-part="line-fill"]')].map((el) => el.style.getPropertyValue('--fill'))
const four = (progress = true) => (
  <StrictMode>
    <ITimeline progress={progress}>{[0, 1, 2, 3].map((i) => <ITimelineItem key={i} color="green">Item {i}</ITimelineItem>)}</ITimeline>
  </StrictMode>
)

describe('ITimelineItem', () => {
  it('takes a colour name, a hex colour, and blue for anything else', () => {
    render(
      <ITimeline>
        <ITimelineItem color="success">name</ITimelineItem>
        <ITimelineItem color="#1e3a8a">hex</ITimelineItem>
        <ITimelineItem color="red;position:fixed">bad</ITimelineItem>
        <ITimelineItem color="constructor">inherited</ITimelineItem>
        <ITimelineItem>none</ITimelineItem>
      </ITimeline>,
    )
    expect(item('name').className).toBe('ispa-timeline-item ispa-timeline-item--success')
    expect(item('hex').className).toBe('ispa-timeline-item')
    expect(item('hex').querySelector<HTMLElement>('[data-part="dot"]')!.style.backgroundColor).toBe('rgb(30, 58, 138)')
    for (const text of ['bad', 'inherited', 'none']) {
      expect(item(text).className).toContain('--blue')
      expect(item(text).querySelector('[data-part="dot"]')!.hasAttribute('style')).toBe(false)
    }
  })
})

describe('ITimeline', () => {
  it('is a list, and passes other attributes', () => {
    render(<ITimeline aria-label="Order" className="mine"><ITimelineItem id="first">One</ITimelineItem></ITimeline>)
    expect(screen.getByRole('list', { name: 'Order' }).className).toBe('ispa-timeline mine')
    expect(item('One').id).toBe('first')
    expect(item('One').dataset.state).toBeUndefined()
  })

  it('with progress is lit and full without the motion switch', () => {
    render(four())
    expect(states()).toEqual(Array(4).fill('lit'))
    expect(fills()).toEqual(['', '', '', ''])
    expect(item('Item 0').className).toBe('ispa-timeline-item ispa-timeline-item--progress')
  })

  it('follows the scroll under the switch, and goes back when it is turned off', async () => {
    document.documentElement.dataset.motion = 'expressive'
    render(four())
    expect(states()).toEqual(['lit', 'lit', 'idle', 'idle'])
    expect(fills()).toEqual(['1', '0.5', '0', '0'])
    document.documentElement.removeAttribute('data-motion')
    await vi.waitFor(() => expect(states()).toEqual(Array(4).fill('lit')))
  })

  it('keeps the states of the scroll when it renders again', () => {
    document.documentElement.dataset.motion = 'expressive'
    const { rerender } = render(four())
    rerender(four())
    expect(states()).toEqual(['lit', 'lit', 'idle', 'idle'])
  })

  it('stops listening when progress ends and when it is removed', () => {
    document.documentElement.dataset.motion = 'expressive'
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const scrolls = (spy: typeof add | typeof remove) => spy.mock.calls.filter(([type]) => type === 'scroll').length
    const { rerender, unmount } = render(four())
    rerender(four(false))
    expect(scrolls(add)).toBeGreaterThan(0)
    expect(scrolls(remove)).toBe(scrolls(add))
    // The core leaves `data-state` at lit; without the modifier no style reads it.
    expect(item('Item 3').className).toBe('ispa-timeline-item ispa-timeline-item--green')
    expect(fills()).toEqual([])
    rerender(four())
    unmount()
    expect(scrolls(remove)).toBe(scrolls(add))
  })
})
