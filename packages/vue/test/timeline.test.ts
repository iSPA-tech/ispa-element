import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ITimeline, ITimelineItem, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const make = (template: string) => mount({ components: { ITimeline, ITimelineItem }, template }, { global: { plugins: [IspaElement] } })

describe('ITimeline', () => {
  it('match their contracts', () => {
    expectContract(ITimeline, 'timeline')
    expectContract(ITimelineItem, 'timeline-item')
  })

  it('is a list of items with their content', () => {
    const w = make('<ITimeline mode="left"><ITimelineItem>One</ITimelineItem><ITimelineItem>Two</ITimelineItem></ITimeline>')
    expect(w.get('ol').element.tagName).toBe('OL')
    const items = w.findAll('li')
    expect(items.map((i) => i.text())).toEqual(['One', 'Two'])
  })

  it('the line is drawn by every item and hidden after the last', () => {
    const w = make('<ITimeline><ITimelineItem>One</ITimelineItem><ITimelineItem>Two</ITimelineItem></ITimeline>')
    for (const line of w.findAll('[data-part="line"]')) expect(line.classes()).toContain('group-last/timeline:hidden')
  })

  it('colour names set the dot, unknown names draw the default, a hex colour fills it', () => {
    const w = make(
      '<ITimeline><ITimelineItem color="green">a</ITimelineItem><ITimelineItem color="red">b</ITimelineItem><ITimelineItem color="gray">c</ITimelineItem><ITimelineItem color="nonsense">d</ITimelineItem><ITimelineItem color="#1e3a8a">e</ITimelineItem><ITimelineItem>f</ITimelineItem></ITimeline>',
    )
    const dots = w.findAll('[data-part="dot"]')
    expect(dots[0]!.classes()).toContain('bg-green-500')
    expect(dots[1]!.classes()).toContain('bg-red-500')
    expect(dots[2]!.classes()).toContain('bg-base-400')
    expect(dots[3]!.classes()).toContain('bg-blue-500')
    expect(dots[4]!.attributes('style')).toContain('background-color: rgb(30, 58, 138)')
    expect(dots[5]!.classes()).toContain('bg-blue-500')
  })

  it('the dot is decoration', () => {
    const w = make('<ITimeline><ITimelineItem>a</ITimelineItem></ITimeline>')
    expect(w.get('[data-part="dot"]').attributes('aria-hidden')).toBe('true')
  })
})
