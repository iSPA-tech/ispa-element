import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ISteps, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const ITEMS = [{ title: 'Understand', description: 'Read the report' }, { title: 'Verify' }, { title: 'Apply', subTitle: '3 days' }, { title: 'Close' }]
const make = (props: Record<string, unknown> = {}) => mount(ISteps, { props: { items: ITEMS, ...props }, global: { plugins: [IspaElement] } })
const statuses = (w: ReturnType<typeof make>) => w.findAll('li').map((li) => li.attributes('data-status'))

describe('ISteps', () => {
  it('matches its contract', () => expectContract(ISteps, 'steps'))

  it('is a list with a step for every item, with titles, sub titles and descriptions', () => {
    const w = make()
    expect(w.get('ol').element.tagName).toBe('OL')
    expect(w.findAll('li')).toHaveLength(4)
    expect(w.findAll('[data-part="title"]').map((t) => t.text())).toEqual(['Understand', 'Verify', 'Apply', 'Close'])
    expect(w.get('[data-part="description"]').text()).toBe('Read the report')
    expect(w.get('[data-part="subtitle"]').text()).toBe('3 days')
  })

  it('steps before current are finished, current is in process, later ones wait', () => {
    expect(statuses(make({ current: 2 }))).toEqual(['finish', 'finish', 'process', 'wait'])
    expect(statuses(make())).toEqual(['process', 'wait', 'wait', 'wait'])
  })

  it('status applies to the current step, and an item status overrides', () => {
    expect(statuses(make({ current: 1, status: 'error' }))).toEqual(['finish', 'error', 'wait', 'wait'])
    expect(statuses(make({ current: 1, items: [{ title: 'a' }, { title: 'b' }, { title: 'c', status: 'error' }] }))).toEqual(['finish', 'process', 'error'])
  })

  it('the current step is marked for a screen reader, and finished and failed steps say so', () => {
    const w = make({ current: 2 })
    const lis = w.findAll('li')
    expect(lis.map((li) => li.attributes('aria-current'))).toEqual([undefined, undefined, 'step', undefined])
    expect(lis[0]!.get('.sr-only').text()).toBe('Completed')
    expect(lis[3]!.find('.sr-only').exists()).toBe(false)
    expect(make({ current: 0, status: 'error' }).get('.sr-only').text()).toBe('Error')
  })

  it('shows a number, a check mark for a finished step and a cross for an error', () => {
    const w = make({ current: 1 })
    const icons = w.findAll('[data-part="icon"]')
    expect(icons[0]!.find('svg').exists()).toBe(true)
    expect(icons[1]!.text()).toBe('2')
    expect(icons[3]!.text()).toBe('4')
    expect(make({ current: 0, status: 'error' }).find('[data-part="icon"] svg').exists()).toBe(true)
  })

  it('small has the smaller icon, and the last step has no connector', () => {
    expect(make({ size: 'small' }).get('[data-part="icon"]').classes()).toContain('size-6')
    expect(make().get('[data-part="icon"]').classes()).toContain('size-8')
    const w = make()
    for (const line of w.findAll('[data-part="connector"]')) expect(line.classes()).toContain('group-last/step:hidden')
  })

  it('a connector after a finished step takes the primary colour', () => {
    const lines = make({ current: 2 }).findAll('[data-part="connector"]')
    expect(lines[0]!.classes()).toContain('bg-primary-mark')
    expect(lines[2]!.classes()).toContain('bg-border')
  })

  it('puts the titles under the icons from four steps on', () => {
    const head = (n: number) => mount(ISteps, { props: { items: Array.from({ length: n }, (_, i) => ({ title: `Step ${i}` })) }, global: { plugins: [IspaElement] } }).get('[data-part="title-row"]').classes()
    expect(head(3)).not.toContain('@min-[28rem]:basis-full')
    expect(head(5)).toContain('@min-[28rem]:basis-full')
  })
})
