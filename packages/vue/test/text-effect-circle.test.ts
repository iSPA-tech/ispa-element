import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { ITextEffect } from '../src/index.ts'
import { expectContract } from './contract.ts'

const circle = (props: Record<string, unknown> = {}) => mount(ITextEffect, { props: { effect: 'circle', text: 'Open today', ...props } })

describe('ITextEffect circle', () => {
  it('puts the real text once in sr-only and hides the ring from assistive technology', () => {
    const w = circle()
    expect(w.get('[data-part="text"]').classes()).toContain('sr-only')
    expect(w.get('[data-part="text"]').text()).toBe('Open today')
    const ring = w.get('svg[data-part="ring"]')
    expect(ring.attributes('aria-hidden')).toBe('true')
    expect(ring.attributes('focusable')).toBe('false')
    // The visible text is only inside the ring; everything outside it is the one sr-only copy.
    expect(w.text().replace(ring.text(), '').trim()).toBe('Open today')
  })

  it('writes the text on a circular path with textPath and fills the ring', () => {
    const w = circle({ text: 'New' })
    const path = w.get('defs path, path[id]')
    const textPath = w.get('textPath')
    expect(textPath.attributes('href')).toBe(`#${path.attributes('id')}`)
    expect(path.attributes('d')).toContain('a38 38')
    expect(textPath.attributes('textLength')).toBe('238.76')
    expect(textPath.attributes('lengthAdjust')).toBe('spacing')
    expect(textPath.text().startsWith('New • New • ')).toBe(true)
  })

  it('size is the width of the ring and it never outgrows its container', () => {
    const ring = circle({ size: 200 }).get('svg')
    expect(ring.attributes('style')).toContain('width: 200px')
    expect(ring.classes()).toContain('max-w-full')
    expect(ring.classes()).toContain('aspect-square')
    expect(circle().get('svg').attributes('style')).toContain('width: 120px')
  })

  it('turns a group inside the box (so the box never grows), only through expressive: utilities, slow by default, and not at all with none', () => {
    expect(circle().get('svg g').classes()).toContain('origin-[50px_50px]')
    expect(circle().get('svg').classes().some((c) => c.includes('animate'))).toBe(false)
    expect(circle().get('svg g').classes()).toContain('expressive:animate-spin-slow')
    const normal = circle({ speed: 'normal' }).get('svg g').classes()
    expect(normal).toContain('expressive:animate-spin-slow')
    expect(normal).toContain('expressive:[animation-duration:2s]')
    expect(circle({ speed: 'none' }).get('svg g').classes().some((c) => c.includes('animate'))).toBe(false)
    expect(circle({ speed: 'bogus' }).get('svg g').classes()).toContain('expressive:animate-spin-slow')
    // Nothing turns without the layer: no class without the prefix.
    expect(circle().get('svg g').classes().filter((c) => c.includes('animate') && !c.startsWith('expressive:'))).toEqual([])
  })

  it('an empty text draws no ring, and markup characters are escaped', async () => {
    const empty = circle({ text: '   ' })
    expect(empty.find('svg').exists()).toBe(false)
    expect(circle({ text: '' }).text()).toBe('')
    const html = await renderToString(createSSRApp({ render: () => h(ITextEffect, { effect: 'circle', text: '<b>x</b> & y' }) }))
    expect(html).not.toContain('<b>')
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt; &amp; y')
  })

  it('two rings on a page get two paths with different ids', () => {
    const w = mount({ components: { ITextEffect }, template: '<div><ITextEffect effect="circle" text="One" /><ITextEffect effect="circle" text="Two" /></div>' })
    const ids = w.findAll('path[id]').map((p) => p.attributes('id'))
    expect(ids).toHaveLength(2)
    expect(ids[0]).not.toBe(ids[1])
  })

  it('matches its contract', () => {
    expectContract(ITextEffect, 'text-effect')
  })
})
