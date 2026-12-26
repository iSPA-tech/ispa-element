import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { IButton, IspaElement } from '../src/index.ts'

const make = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = { default: () => 'Save' }, plugin: Record<string, unknown> = {}) =>
  mount(IButton, { props, slots: slots as never, global: { plugins: [[IspaElement, plugin]] } })

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('IButton done', () => {
  it('shows a check in the icon slot, data-state done and a hidden "Done" after the label', () => {
    const w = make({ done: true, variant: 'primary' })
    expect(w.attributes('data-state')).toBe('done')
    expect(w.find('[data-part="done-icon"]').exists()).toBe(true)
    expect(w.get('[data-part="done-icon"]').attributes('aria-hidden')).toBe('true')
    expect(w.text()).toBe('SaveDone')
    expect(w.get('[data-part="done-text"]').classes()).toContain('sr-only')
    // The label stays.
    expect(w.text().startsWith('Save')).toBe(true)
  })

  it('takes the success tone of its variant', () => {
    const tone = (variant: string, extra: Record<string, unknown> = {}) => make({ done: true, variant, ...extra }).classes().join(' ')
    expect(tone('primary')).toContain('bg-success text-white')
    expect(tone('primary')).not.toContain('bg-primary')
    expect(tone('solid-green')).toContain('bg-success text-white')
    expect(tone('default')).toContain('inset-ring-success')
    expect(tone('ghost')).toContain('text-success-ink')
    expect(tone('link')).toContain('text-success-ink')
    expect(tone('blue')).toContain('bg-success-soft text-success-ink')
    // A disabled button keeps its disabled look.
    expect(make({ done: true, variant: 'primary', disabled: true }).classes().join(' ')).not.toContain('bg-success')
  })

  it('done replaces the page icon and the spinner; without done nothing changes', () => {
    const icon = () => h('i', { 'data-testid': 'own' })
    const done = make({ done: true }, { icon, default: () => 'Save' })
    expect(done.find('[data-testid="own"]').exists()).toBe(false)
    expect(done.find('[data-part="done-icon"]').exists()).toBe(true)
    const loadingDone = make({ done: true, loading: true })
    expect(loadingDone.find('.animate-spin').exists()).toBe(false)
    const idle = make({ done: false }, { icon, default: () => 'Save' })
    expect(idle.find('[data-testid="own"]').exists()).toBe(true)
    expect(idle.attributes('data-state')).toBeUndefined()
    expect(idle.find('[data-part="done-text"]').exists()).toBe(false)
  })

  it('gives the icon room only when there is one to show, and none when the page does not use done', () => {
    const slot = (props: Record<string, unknown>, slots?: Record<string, unknown>) => make(props, slots as never).find('[data-part="icon-slot"]')
    // Nothing to show: the button is as wide as its label. The negative margin takes the gap of the button back.
    for (const props of [{ done: false }, { doneFor: 1000 }]) {
      expect(slot(props).classes(), JSON.stringify(props)).toEqual(expect.arrayContaining(['w-0', '-me-1.5', 'transition-[width,margin]']))
    }
    // The spinner and the check draw inside the slot, which grows to 16px.
    for (const props of [{ done: false, loading: true }, { done: true }]) {
      expect(slot(props).classes(), JSON.stringify(props)).toEqual(expect.arrayContaining(['w-4', 'transition-[width,margin]']))
      expect(slot(props).classes()).not.toContain('-me-1.5')
    }
    expect(slot({ done: false, loading: true }).find('.animate-spin').exists()).toBe(true)
    expect(slot({ done: true }).find('[data-part="done-icon"]').exists()).toBe(true)
    // An icon of the page keeps the room in every state, so the width never changes.
    const icon = { icon: () => h('i'), default: () => 'Save' }
    for (const props of [{ done: false }, { done: false, loading: true }, { done: true }]) {
      expect(slot(props, icon).classes(), JSON.stringify(props)).toContain('size-4')
    }
    expect(slot({}).exists()).toBe(false)
    expect(slot({ loading: true }).exists()).toBe(false)
  })

  it('doneFor asks to clear done after that time, once, and not when it is 0', async () => {
    const w = make({ done: true, doneFor: 1500 })
    await vi.advanceTimersByTimeAsync(1499)
    expect(w.emitted('update:done')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(w.emitted('update:done')).toEqual([[false]])
    await vi.advanceTimersByTimeAsync(5000)
    expect(w.emitted('update:done')).toHaveLength(1)
    const manual = make({ done: true })
    await vi.advanceTimersByTimeAsync(5000)
    expect(manual.emitted('update:done')).toBeUndefined()
  })

  it('doneFor counts again from each time done turns on, and the timer dies with the button', async () => {
    const w = make({ done: false, doneFor: 1000 })
    await w.setProps({ done: true })
    await vi.advanceTimersByTimeAsync(600)
    await w.setProps({ done: false })
    await vi.advanceTimersByTimeAsync(2000)
    expect(w.emitted('update:done')).toBeUndefined()
    await w.setProps({ done: true })
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.emitted('update:done')).toEqual([[false]])
    await w.setProps({ done: false })
    await w.setProps({ done: true })
    const seen = w.emitted('update:done')!
    w.unmount()
    await vi.advanceTimersByTimeAsync(3000)
    expect(seen).toHaveLength(1)
  })

  it('the check animates only through expressive: and the string is translatable', () => {
    const w = make({ done: true }, { default: () => 'Lưu' }, { t: (key: string, fallback: string) => (key === 'ispa.button.done' ? 'Xong' : fallback) })
    expect(w.get('[data-part="done-icon"]').classes()).toContain('expressive:animate-icon-pop')
    expect(w.get('[data-part="done-icon"]').classes().filter((c) => c.includes('animate') && !c.startsWith('expressive:'))).toEqual([])
    expect(w.get('[data-part="done-text"]').text()).toBe('Xong')
  })
})
