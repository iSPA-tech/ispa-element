import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { IList, IListItem, IListItemMeta, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const ROWS = [{ id: 1, title: 'First', description: 'One' }, { id: 2, title: 'Second', description: 'Two' }, { id: 3, title: 'Third' }]
const make = (template: string, state: Record<string, unknown> = {}) =>
  mount({ components: { IList, IListItem, IListItemMeta }, setup: () => ({ rows: ROWS, ...state }), template }, { global: { plugins: [IspaElement] } })

describe('IList', () => {
  it('match their contracts', () => {
    expectContract(IList, 'list')
    expectContract(IListItem, 'list-item')
    expectContract(IListItemMeta, 'list-item-meta')
  })

  it('renderItem draws every record with item and index', () => {
    const w = make('<IList :data-source="rows"><template #renderItem="{ item, index }"><IListItem>{{ index }}:{{ item.title }}</IListItem></template></IList>')
    expect(w.get('ul').element.tagName).toBe('UL')
    expect(w.findAll('li').map((li) => li.text())).toEqual(['0:First', '1:Second', '2:Third'])
  })

  it('split draws a line between items, and can be turned off', () => {
    const on = make('<IList :data-source="rows"><template #renderItem="{ item }"><IListItem>{{ item.title }}</IListItem></template></IList>')
    expect(on.get('ul').attributes('data-split')).toBe('true')
    expect(on.get('li').classes()).toContain('group-data-[split=true]/list:border-b')
    const off = make('<IList :data-source="rows" :split="false"><template #renderItem="{ item }"><IListItem>{{ item.title }}</IListItem></template></IList>')
    expect(off.get('ul').attributes('data-split')).toBeUndefined()
  })

  it('vertical keeps the content and the extra block apart', () => {
    const w = make(
      '<IList :data-source="rows" item-layout="vertical"><template #renderItem="{ item }"><IListItem>{{ item.title }}<template #extra><i>pic</i></template><template #actions><button>Like</button></template></IListItem></template></IList>',
    )
    expect(w.get('ul').attributes('data-layout')).toBe('vertical')
    expect(w.get('li [data-part="extra"]').text()).toBe('pic')
    expect(w.get('li [data-part="actions"]').text()).toBe('Like')
  })

  it('meta shows title and description from props, and slots override them', () => {
    const w = make('<IListItemMeta title="Name" description="About" /><IListItemMeta title="Ignored"><template #title>Custom</template><template #avatar><b>A</b></template></IListItemMeta>')
    const metas = w.findAll('[data-part="title"]')
    expect(metas.map((m) => m.text())).toEqual(['Name', 'Custom'])
    expect(w.get('[data-part="description"]').text()).toBe('About')
    expect(w.findAll('[data-part="description"]')).toHaveLength(1) // none when there is none
    expect(w.get('[data-part="avatar"]').text()).toBe('A')
  })

  it('an empty list shows the empty text or the empty slot', () => {
    expect(make('<IList :data-source="[]" />').get('[data-part="empty"]').text()).toBe('No data')
    expect(make('<IList :data-source="[]"><template #empty>Nothing here</template></IList>').get('[data-part="empty"]').text()).toBe('Nothing here')
    expect(make('<IList :data-source="[]" />').find('li').exists()).toBe(false)
  })

  it('children written by hand follow the records', () => {
    const w = make('<IList :data-source="[]"><IListItem>Manual</IListItem></IList>')
    expect(w.findAll('li').map((li) => li.text())).toEqual(['Manual'])
    expect(w.find('[data-part="empty"]').exists()).toBe(false)
  })

  it('shows placeholder rows while loading, not the empty text', () => {
    const w = make('<IList :data-source="[]" loading />')
    expect(w.get('[data-part="loading"]').attributes('aria-busy')).toBe('true')
    expect(w.find('[data-part="empty"]').exists()).toBe(false)
  })

  it('stacks the actions under the content on a phone', () => {
    const w = make('<IList><IListItem>A<template #actions><button>Edit</button></template></IListItem></IList>')
    expect(w.get('li').classes()).toEqual(expect.arrayContaining(['flex-col', 'sm:flex-row']))
    expect(w.get('[data-part="actions"]').classes()).toContain('flex-wrap')
  })
})

