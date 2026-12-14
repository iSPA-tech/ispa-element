import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { IRate, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

function make(template: string, state: Record<string, unknown> = {}) {
  return mount({ components: { IRate }, setup: () => state, template }, { attachTo: document.body, global: { plugins: [IspaElement] } })
}
const star = (w: ReturnType<typeof make>, n: number, half = false) => w.findAll(`[data-star="${n}"]`)[half ? 0 : 1] ?? w.get(`[data-star="${n}"]`)
const slider = (w: ReturnType<typeof make>) => w.get('[role="slider"]')

describe('IRate', () => {
  it('matches its contract', () => expectContract(IRate, 'rate'))

  it('click sets the value and the same star clears it', async () => {
    const v = ref(0)
    const w = make('<IRate v-model="v" />', { v })
    await w.get('[data-star="3"]').trigger('click')
    expect(v.value).toBe(3)
    expect(slider(w).attributes('aria-valuenow')).toBe('3')
    await w.get('[data-star="3"]').trigger('click')
    expect(v.value).toBe(0)
  })

  it('allowClear false keeps the value on a second click', async () => {
    const v = ref(2)
    const w = make('<IRate v-model="v" :allow-clear="false" />', { v })
    await w.get('[data-star="2"]').trigger('click')
    expect(v.value).toBe(2)
  })

  it('half stars with allowHalf', async () => {
    const v = ref(0)
    const w = make('<IRate v-model="v" allow-half />', { v })
    await w.get('[data-star="3"] [data-half]').trigger('click')
    expect(v.value).toBe(2.5)
    await w.get('[data-star="3"] [data-full]').trigger('click')
    expect(v.value).toBe(3)
    expect(slider(w).attributes('aria-valuetext')).toBe('3 of 5 stars')
  })

  it('arrow keys change the value by a step, Home and End jump', async () => {
    const v = ref(2)
    const w = make('<IRate v-model="v" allow-half />', { v })
    await slider(w).trigger('keydown', { key: 'ArrowRight' })
    expect(v.value).toBe(2.5)
    await slider(w).trigger('keydown', { key: 'ArrowUp' })
    expect(v.value).toBe(3)
    await slider(w).trigger('keydown', { key: 'ArrowLeft' })
    expect(v.value).toBe(2.5)
    await slider(w).trigger('keydown', { key: 'End' })
    expect(v.value).toBe(5)
    await slider(w).trigger('keydown', { key: 'ArrowRight' })
    expect(v.value).toBe(5)
    await slider(w).trigger('keydown', { key: 'Home' })
    expect(v.value).toBe(0)
  })

  it('whole steps without allowHalf', async () => {
    const v = ref(2.5)
    const w = make('<IRate v-model="v" />', { v })
    await slider(w).trigger('keydown', { key: 'ArrowRight' })
    expect(v.value).toBe(3)
  })

  it('the pointer previews and reports hoverChange', async () => {
    const hovered: unknown[] = []
    const w = make('<IRate :model-value="1" @hover-change="onHover" />', { onHover: (n: unknown) => hovered.push(n) })
    await w.get('[data-star="4"]').trigger('mouseenter')
    expect(hovered).toEqual([4])
    expect(w.get('[data-star="4"]').attributes('data-fill')).toBe('full')
    await w.get('[role="slider"]').trigger('mouseleave')
    expect(hovered).toEqual([4, undefined])
    expect(w.get('[data-star="4"]').attributes('data-fill')).toBe('none')
  })

  it('disabled is an image of the score with no focus and no change', async () => {
    const v = ref(3.5)
    const w = make('<IRate v-model="v" disabled allow-half />', { v })
    const img = w.get('[role="img"]')
    expect(img.attributes('aria-label')).toBe('3.5 of 5 stars')
    expect(img.attributes('tabindex')).toBeUndefined()
    expect(w.find('[role="slider"]').exists()).toBe(false)
    await w.get('[data-star="1"]').trigger('click')
    expect(v.value).toBe(3.5)
  })

  it('count sets the number of stars', () => {
    const w = make('<IRate :model-value="1" :count="3" />')
    expect(w.findAll('[data-star]')).toHaveLength(3)
    expect(slider(w).attributes('aria-valuemax')).toBe('3')
  })

  it('page attributes such as aria-labelledby reach the slider', () => {
    const w = make('<IRate :model-value="1" aria-labelledby="x" data-testid="r" />')
    expect(slider(w).attributes('aria-labelledby')).toBe('x')
    expect(slider(w).attributes('data-testid')).toBe('r')
  })
})
