import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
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
    for (const line of w.findAll('[data-part="line"]')) expect(line.classes()).toContain('[:last-child>&]:hidden')
  })

  it('colour names set the dot, unknown names draw the default, a hex colour fills it', () => {
    const w = make(
      '<ITimeline><ITimelineItem color="green">a</ITimelineItem><ITimelineItem color="red">b</ITimelineItem><ITimelineItem color="gray">c</ITimelineItem><ITimelineItem color="nonsense">d</ITimelineItem><ITimelineItem color="#1e3a8a">e</ITimelineItem><ITimelineItem>f</ITimelineItem></ITimeline>',
    )
    const dots = w.findAll('[data-part="dot"]')
    expect(dots[0]!.classes()).toContain('bg-green-500')
    expect(dots[1]!.classes()).toContain('bg-red-500')
    expect(dots[2]!.classes()).toContain('bg-ink-faint')
    expect(dots[3]!.classes()).toContain('bg-blue-500')
    expect(dots[4]!.attributes('style')).toContain('background-color: rgb(30, 58, 138)')
    expect(dots[5]!.classes()).toContain('bg-blue-500')
  })

  it('a colour from data cannot carry more CSS, and a name every object has is unknown', async () => {
    const evil = 'rgb(0,0,0);position:fixed;inset:0'
    const html = await renderToString(createSSRApp({ render: () => h(ITimelineItem, { color: evil }) }))
    expect(html).not.toContain('position:fixed')
    const w = make('<ITimeline><ITimelineItem color="constructor">a</ITimelineItem><ITimelineItem color="#12345678">b</ITimelineItem></ITimeline>')
    const dots = w.findAll('[data-part="dot"]')
    expect(dots[0]!.classes()).toContain('bg-blue-500')
    expect(dots[1]!.attributes('style')).toContain('background-color')
  })

  it('keeps the list role', () => {
    expect(make('<ITimeline />').get('ol').attributes('role')).toBe('list')
  })

  it('the dot is decoration', () => {
    const w = make('<ITimeline><ITimelineItem>a</ITimelineItem></ITimeline>')
    expect(w.get('[data-part="dot"]').attributes('aria-hidden')).toBe('true')
  })
})

describe('ITimelineItem state', () => {
  it('says the state in words and draws an icon in place of the dot', () => {
    const w = make('<ITimeline><ITimelineItem color="red" label="Failed" icon="close">Payment</ITimelineItem></ITimeline>')
    expect(w.get('[data-part="content"]').text()).toBe('Failed: Payment')
    expect(w.get('[data-part="icon"]').classes()).toContain('text-red-500')
  })
})
