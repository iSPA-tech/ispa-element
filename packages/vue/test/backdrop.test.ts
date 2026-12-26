import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { IBackdrop, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const mountIt = (props: Record<string, unknown> = {}) => mount(IBackdrop, { props, attachTo: document.body, global: { plugins: [IspaElement] } })
const cls = (w: ReturnType<typeof mountIt>, part: string) => w.get(`[data-part="${part}"]`).classes().join(' ')

describe('IBackdrop', () => {
  it('matches its contract', () => {
    expectContract(IBackdrop, 'backdrop')
  })

  it('is decorative: hidden from assistive technology, no pointer events, behind the content', () => {
    const w = mountIt()
    expect(w.attributes('aria-hidden')).toBe('true')
    for (const c of ['pointer-events-none', 'absolute', 'inset-0', '-z-10', 'overflow-hidden']) expect(w.classes()).toContain(c)
    expect(w.text()).toBe('')
    expect(w.find('canvas').exists()).toBe(false)
  })

  it('draws a grid with a radial fade and two beams by default', () => {
    const w = mountIt()
    expect(w.attributes('data-variant')).toBe('grid')
    expect(cls(w, 'pattern')).toContain('linear-gradient')
    expect(cls(w, 'layer')).toContain('radial-gradient')
    expect(w.findAll('[data-part="beam"]')).toHaveLength(2)
    expect(w.findAll('[data-part="blob"]')).toHaveLength(0)
  })

  it('the beams run only under the expressive motion switch, so the calm render is the static pattern', () => {
    const beam = mountIt().get('[data-part="beam"]').classes()
    expect(beam).toContain('hidden')
    expect(beam).toContain('expressive:block')
    expect(beam).toContain('expressive:animate-beam')
  })

  it('dots draws a dot pattern and no beams', () => {
    const w = mountIt({ variant: 'dots' })
    expect(w.attributes('data-variant')).toBe('dots')
    expect(cls(w, 'pattern')).toContain('radial-gradient')
    expect(w.findAll('[data-part="beam"]')).toHaveLength(0)
  })

  it('aurora draws three blurred blobs that drift only under the expressive motion switch', () => {
    const w = mountIt({ variant: 'aurora' })
    const blobs = w.findAll('[data-part="blob"]')
    expect(blobs).toHaveLength(3)
    for (const blob of blobs) {
      expect(blob.classes()).toContain('blur-3xl')
      expect(blob.classes()).toContain('expressive:animate-aurora')
    }
    expect(w.findAll('[data-part="pattern"]')).toHaveLength(0)
  })

  it('fade picks the mask: none has no mask, bottom fades downward, radial fades outward', () => {
    expect(cls(mountIt({ fade: 'none' }), 'layer')).not.toContain('mask-image')
    expect(cls(mountIt({ fade: 'bottom' }), 'layer')).toContain('to_bottom')
    expect(cls(mountIt({ fade: 'radial' }), 'layer')).toContain('ellipse_at_center')
  })

  it('color primary uses the brand colour, neutral the border colour', () => {
    expect(cls(mountIt({ color: 'primary' }), 'pattern')).toContain('--color-primary')
    expect(cls(mountIt({ color: 'neutral' }), 'pattern')).toContain('--color-border')
    expect(cls(mountIt({ variant: 'aurora', color: 'primary' }), 'blob')).toContain('bg-primary')
  })

  it('falls back to the defaults for unknown values', () => {
    const w = mountIt({ variant: 'stars', fade: 'diagonal', color: 'pink' })
    expect(w.attributes('data-variant')).toBe('grid')
    expect(cls(w, 'layer')).toContain('ellipse_at_center')
    expect(cls(w, 'pattern')).toContain('--color-border')
  })

  it('keeps the centre clear by default, where the text is', () => {
    expect(cls(mountIt(), 'layer')).toContain('transparent_25%,#000_80%')
  })
})
