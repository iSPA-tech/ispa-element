import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ICompareSlider, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const before = { src: '/before.jpg', alt: 'The room before' }
const after = { src: '/after.jpg', alt: 'The room after' }
const mountIt = (props: Record<string, unknown> = {}) =>
  mount(ICompareSlider, { props: { before, after, ratio: '16/9', ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })
const range = (w: ReturnType<typeof mountIt>) => w.get('input[type="range"]')
const pos = (w: ReturnType<typeof mountIt>) => w.element.style.getPropertyValue('--pos')

describe('ICompareSlider', () => {
  it('reserves its box from the ratio and shows both pictures', () => {
    const w = mountIt()
    expect(w.attributes('style')).toContain('aspect-ratio: 16/9')
    const imgs = w.findAll('img')
    expect(imgs).toHaveLength(2)
    expect(imgs.map((i) => i.attributes('src')).sort()).toEqual(['/after.jpg', '/before.jpg'])
    expect(w.get('img[src="/before.jpg"]').attributes('alt')).toBe('The room before')
    expect(w.get('img[src="/after.jpg"]').attributes('alt')).toBe('The room after')
  })

  it('pictures load lazily and carry the size taken from the ratio', () => {
    const img = mountIt().get('img')
    expect(img.attributes('loading')).toBe('lazy')
    expect(img.attributes('decoding')).toBe('async')
    expect(img.attributes('width')).toBe('16')
    expect(img.attributes('height')).toBe('9')
    expect(mountIt({ ratio: '1.5' }).get('img').attributes('width')).toBeUndefined()
  })

  it('warns in development without a ratio', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mountIt({ ratio: '' })
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ratio'))
    warn.mockClear()
    mountIt()
    expect(warn).not.toHaveBeenCalled()
  })

  it('starts at 50 with the before picture clipped to the divider', () => {
    const w = mountIt()
    expect(pos(w)).toBe('50%')
    expect((range(w).element as HTMLInputElement).value).toBe('50')
    expect(w.get('img[src="/before.jpg"]').attributes('style')).toContain('clip-path: inset(0 calc(100% - var(--pos)) 0 0)')
    expect(w.get('img[src="/after.jpg"]').attributes('style') ?? '').not.toContain('clip-path')
  })

  it('the range is a native range named from the string, read as a percentage', () => {
    const r = range(mountIt())
    expect(r.attributes('min')).toBe('0')
    expect(r.attributes('max')).toBe('100')
    expect(r.attributes('step')).toBe('1')
    expect(r.attributes('aria-label')).toBe('Comparison position')
    expect(r.attributes('aria-valuetext')).toBe('50% Before')
    expect(r.classes()).toContain('opacity-0')
    expect(r.classes()).toContain('cursor-ew-resize')
    expect(mountIt({ label: 'Compare' }).get('input').attributes('aria-label')).toBe('Compare')
  })

  it('clamps the value and falls back to 50 for what is not a number', () => {
    expect(pos(mountIt({ modelValue: 150 }))).toBe('100%')
    expect(pos(mountIt({ modelValue: -5 }))).toBe('0%')
    expect(pos(mountIt({ modelValue: Number.NaN }))).toBe('50%')
    expect(pos(mountIt({ modelValue: '30' }))).toBe('30%')
    expect(pos(mountIt({ modelValue: 'abc' }))).toBe('50%')
  })

  it('moving the range moves the divider and emits update:modelValue; letting go emits change', async () => {
    const w = mountIt()
    await range(w).setValue(70)
    expect(pos(w)).toBe('70%')
    expect(range(w).attributes('aria-valuetext')).toBe('70% Before')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([70])
    await range(w).trigger('change')
    expect(w.emitted('change')?.at(-1)).toEqual([70])
  })

  it('follows a new modelValue', async () => {
    const w = mountIt({ modelValue: 20 })
    await w.setProps({ modelValue: 80 })
    expect(pos(w)).toBe('80%')
    expect((range(w).element as HTMLInputElement).value).toBe('80')
  })

  it('labels the corners from the strings, overridable', () => {
    const chips = mountIt().findAll('[data-part="chip"]').map((c) => c.text())
    expect(chips).toEqual(['Before', 'After'])
    expect(mountIt({ beforeLabel: 'Trước', afterLabel: 'Sau' }).findAll('[data-part="chip"]').map((c) => c.text())).toEqual(['Trước', 'Sau'])
  })

  it('keeps left-to-right order and shows a focus ring on the handle when the range has focus', () => {
    const w = mountIt()
    expect(w.attributes('dir')).toBe('ltr')
    expect(w.get('[data-part="handle"]').classes().join(' ')).toContain('peer-focus-visible:')
    expect(range(w).classes()).toContain('peer')
  })

  it('does not crash without pictures', () => {
    expect(() => mountIt({ before: null, after: undefined })).not.toThrow()
  })

  it('matches its contract', () => {
    expectContract(ICompareSlider, 'compare-slider')
  })

  it('hides the chip of the side that is covered', () => {
    const hidden = (value: number) => mountIt({ modelValue: value }).findAll('[data-part="chip"]').map((c) => c.classes().includes('opacity-0'))
    expect(hidden(0)).toEqual([true, false])
    expect(hidden(50)).toEqual([false, false])
    expect(hidden(100)).toEqual([false, true])
  })
})
