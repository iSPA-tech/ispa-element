import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { IAvatar, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const make = (props: Record<string, unknown> = {}, slot = '') => mount(IAvatar, { props, slots: slot ? { default: slot } : {}, global: { plugins: [IspaElement] } })

describe('IAvatar', () => {
  it('matches its contract', () => expectContract(IAvatar, 'avatar'))

  it('draws the picture with its alt text', () => {
    const w = make({ src: '/me.png', alt: 'Minh' })
    const img = w.get('img')
    expect(img.attributes('src')).toBe('/me.png')
    expect(img.attributes('alt')).toBe('Minh')
  })

  it('falls back to the slot when the picture fails, and tells the page', async () => {
    const w = make({ src: '/missing.png', alt: 'Minh' }, 'M')
    await w.get('img').trigger('error')
    expect(w.find('img').exists()).toBe(false)
    expect(w.get('[data-part="fallback"]').text()).toBe('M')
    expect(w.emitted('error')).toHaveLength(1)
    // The name is read, not the initial.
    expect(w.get('[role="img"]').attributes('aria-label')).toBe('Minh')
  })

  it('takes a number of pixels as text too', () => {
    expect(make({ size: '72' }).attributes('style')).toContain('--avatar-size: 72px')
  })

  it('falls back when the picture failed before the component was mounted', async () => {
    const complete = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
    const w = make({ src: '/missing.png' }, 'M')
    await w.vm.$nextTick()
    expect(w.find('img').exists()).toBe(false)
    complete.mockRestore()
  })

  it('draws a person icon with no picture and no slot', () => {
    const w = make()
    expect(w.find('svg').exists()).toBe(true)
  })

  it('a new src tries the picture again', async () => {
    const w = make({ src: '/a.png' })
    await w.get('img').trigger('error')
    await w.setProps({ src: '/b.png' })
    expect(w.get('img').attributes('src')).toBe('/b.png')
  })

  it('names and numbers set the size', () => {
    expect(make({ size: 'small' }).classes()).toContain('size-6')
    expect(make({}).classes()).toContain('size-8')
    expect(make({ size: 'large' }).classes()).toContain('size-10')
    const w = make({ size: 72 })
    expect(w.attributes('style')).toContain('--avatar-size: 72px')
    expect(w.classes()).toContain('size-(--avatar-size)')
  })

  it('square keeps a rounded corner, circle is round', () => {
    expect(make({ shape: 'square' }).classes()).toContain('rounded-lg')
    expect(make({}).classes()).toContain('rounded-full')
  })
})
