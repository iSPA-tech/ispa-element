import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { IBox } from '../src/index.ts'
import { expectContract } from './contract.ts'

describe('IBox', () => {
  it('box renders slot', () => {
    const w = mount(IBox, { slots: { default: '<p>Inside</p>' } })
    expect(w.element.tagName).toBe('DIV')
    expect(w.html()).toContain('<p>Inside</p>')
  })

  it('box keeps the admin class string', () => {
    const w = mount(IBox, { attrs: { class: 'mt-4' } })
    expect(w.attributes('class')).toBe(
      'i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0 mt-4',
    )
  })

  it('box matches its contract', () => {
    expectContract(IBox, 'box')
  })
})
