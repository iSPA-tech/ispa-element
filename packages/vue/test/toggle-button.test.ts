import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { IToggleButton, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

const mountIt = (props: Record<string, unknown> = {}) =>
  mount(IToggleButton, { props: { label: 'Like', ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })

describe('IToggleButton', () => {
  it('is a button with aria-pressed and a constant name', async () => {
    const w = mountIt({ count: 12 })
    const button = w.get('button')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-pressed')).toBe('false')
    expect(w.get('[data-part="label"]').text()).toBe('Like')
    await button.trigger('click')
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(w.get('[data-part="label"]').text()).toBe('Like')
  })

  it('flips at once and emits update:pressed and change', async () => {
    const w = mountIt()
    await w.get('button').trigger('click')
    expect(w.emitted('update:pressed')![0]).toEqual([true])
    expect(w.emitted('change')![0]).toEqual([true])
    await w.get('button').trigger('click')
    expect(w.emitted('update:pressed')![1]).toEqual([false])
  })

  it('follows the pressed prop, so the page can revert a failed save', async () => {
    const w = mountIt({ pressed: false })
    await w.get('button').trigger('click')
    expect(w.get('button').attributes('aria-pressed')).toBe('true')
    await w.setProps({ pressed: true })
    await w.setProps({ pressed: false })
    expect(w.get('button').attributes('aria-pressed')).toBe('false')
  })

  it('shows the count with tabular numbers, and none for null', async () => {
    const w = mountIt({ count: 99 })
    const count = w.get('[data-part="count"]')
    expect(count.text()).toBe('99')
    expect(count.classes()).toContain('tabular-nums')
    await w.setProps({ count: null })
    expect(w.find('[data-part="count"]').exists()).toBe(false)
  })

  it('ignores presses while loading, stays focusable and is busy', async () => {
    const w = mountIt({ loading: true })
    const button = w.get('button')
    expect(button.attributes('aria-busy')).toBe('true')
    expect(button.attributes('disabled')).toBeUndefined()
    await button.trigger('click')
    expect(w.emitted('update:pressed')).toBeUndefined()
    expect(button.attributes('aria-pressed')).toBe('false')
  })

  it('draws the icon that was asked for and falls back to the heart', () => {
    const d = (icon: string) => mountIt({ icon }).get('svg path').attributes('d')
    expect(d('star')).not.toBe(d('heart'))
    expect(d('bookmark')).not.toBe(d('heart'))
    expect(d('nope')).toBe(d('heart'))
  })

  it('plays the burst only for a press, and takes it away after 400ms', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    expect(w.get('button').attributes('data-burst')).toBe('false')
    await w.get('button').trigger('click')
    expect(w.get('button').attributes('data-burst')).toBe('true')
    expect(w.findAll('[data-part="burst"]')).toHaveLength(6)
    vi.advanceTimersByTime(400)
    await nextTick()
    expect(w.get('button').attributes('data-burst')).toBe('false')
    await w.get('button').trigger('click')
    expect(w.get('button').attributes('data-burst')).toBe('false')
  })

  it('does not play the burst when the page sets the state', async () => {
    const w = mountIt()
    await w.setProps({ pressed: true })
    expect(w.get('button').attributes('data-burst')).toBe('false')
  })

  it('matches its contract', () => {
    expectContract(IToggleButton, 'toggle-button')
  })

  it('while loading gives the page no click, submits no form and stays focusable', async () => {
    const onClick = vi.fn()
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const w = mount(
      { components: { IToggleButton }, props: { loading: Boolean }, setup: () => ({ onClick, onSubmit }), template: '<form @submit="onSubmit"><IToggleButton label="Like" native-type="submit" :loading="loading" @click="onClick" /></form>' },
      { props: { loading: true }, attachTo: document.body },
    )
    const button = w.get('button').element
    button.focus()
    button.click()
    expect(onClick).not.toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.disabled).toBe(false)
    expect(document.activeElement).toBe(button)
    await w.setProps({ loading: false })
    expect(button.hasAttribute('aria-disabled')).toBe(false)
    button.click()
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
