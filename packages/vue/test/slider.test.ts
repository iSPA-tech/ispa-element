import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { ISlider, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

function make(template: string, state: Record<string, unknown> = {}) {
  const w = mount({ components: { ISlider }, setup: () => state, template }, { attachTo: document.body, global: { plugins: [IspaElement] } })
  // jsdom has no layout: the rail is 200px wide, starting at x = 100.
  const root = w.get('.i-slider').element
  vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ left: 100, right: 300, width: 200, top: 0, bottom: 16, height: 16, x: 100, y: 0, toJSON: () => ({}) })
  return w
}
const thumb = (w: ReturnType<typeof make>) => w.get('[role="slider"]')
const events = (w: ReturnType<typeof make>, name: string) => w.findComponent(ISlider).emitted(name) ?? []
const pointer = (type: string, clientX: number) => new PointerEvent(type, { clientX, pointerId: 1, bubbles: true, cancelable: true })

describe('ISlider', () => {
  it('matches its contract', () => expectContract(ISlider, 'slider'))

  it('the handle is the slider, with its value and range', () => {
    const w = make('<ISlider :model-value="3" :min="1" :max="5" aria-label="Rating" />')
    const t = thumb(w)
    expect(t.attributes('aria-valuemin')).toBe('1')
    expect(t.attributes('aria-valuemax')).toBe('5')
    expect(t.attributes('aria-valuenow')).toBe('3')
    expect(t.attributes('aria-label')).toBe('Rating')
    expect(t.attributes('tabindex')).toBe('0')
    expect(w.get('[data-part="tooltip"]').text()).toBe('3')
  })

  it('a value outside the range is shown at the nearest end', () => {
    const w = make('<ISlider :model-value="9" :min="1" :max="5" />')
    expect(thumb(w).attributes('aria-valuenow')).toBe('5')
  })

  it('keys change the value by a step, a tenth, or to the ends, and afterChange follows each', async () => {
    const v = ref(50)
    const w = make('<ISlider v-model="v" :step="5" />', { v })
    await thumb(w).trigger('keydown', { key: 'ArrowRight' })
    expect(v.value).toBe(55)
    await thumb(w).trigger('keydown', { key: 'ArrowDown' })
    expect(v.value).toBe(50)
    await thumb(w).trigger('keydown', { key: 'PageUp' })
    expect(v.value).toBe(60)
    await thumb(w).trigger('keydown', { key: 'End' })
    expect(v.value).toBe(100)
    await thumb(w).trigger('keydown', { key: 'ArrowRight' })
    expect(v.value).toBe(100) // at the end: nothing changes
    await thumb(w).trigger('keydown', { key: 'Home' })
    expect(v.value).toBe(0)
    expect(events(w, 'change').map((e) => e[0])).toEqual([55, 50, 60, 100, 0])
    expect(events(w, 'afterChange').map((e) => e[0])).toEqual([55, 50, 60, 100, 0])
  })

  it('a press on the rail sets the value, a drag follows the pointer, and afterChange fires on release', async () => {
    const v = ref(0)
    const w = make('<ISlider v-model="v" :min="1" :max="5" />', { v })
    const root = w.get('.i-slider').element
    root.dispatchEvent(pointer('pointerdown', 200)) // the middle of the rail
    expect(v.value).toBe(3)
    root.dispatchEvent(pointer('pointermove', 300))
    expect(v.value).toBe(5)
    root.dispatchEvent(pointer('pointermove', 5000)) // far outside: the maximum
    expect(v.value).toBe(5)
    root.dispatchEvent(pointer('pointermove', 100))
    expect(v.value).toBe(1)
    expect(events(w, 'afterChange')).toHaveLength(0)
    root.dispatchEvent(pointer('pointerup', 100))
    expect(events(w, 'afterChange')).toEqual([[1]])
    // Not pressed any more: a move does nothing.
    root.dispatchEvent(pointer('pointermove', 300))
    expect(v.value).toBe(1)
  })

  it('values snap to the step', async () => {
    const v = ref(0)
    const w = make('<ISlider v-model="v" :step="10" />', { v })
    w.get('.i-slider').element.dispatchEvent(pointer('pointerdown', 100 + 76)) // 38% of the rail
    expect(v.value).toBe(40)
  })

  it('disabled takes no focus and no change', async () => {
    const v = ref(20)
    const w = make('<ISlider v-model="v" disabled />', { v })
    expect(thumb(w).attributes('tabindex')).toBeUndefined()
    expect(thumb(w).attributes('aria-disabled')).toBe('true')
    await thumb(w).trigger('keydown', { key: 'ArrowRight' })
    w.get('.i-slider').element.dispatchEvent(pointer('pointerdown', 250))
    expect(v.value).toBe(20)
  })

  it('the handle sits at the value', () => {
    const w = make('<ISlider :model-value="25" />')
    expect(thumb(w).attributes('style')).toContain('--slider-pos: 25%')
  })
})
