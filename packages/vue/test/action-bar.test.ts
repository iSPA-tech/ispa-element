import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { IActionBar, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountBar = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) =>
  mount(IActionBar, { props, slots: slots as never, attachTo: document.body, global: { plugins: [IspaElement] } })

describe('IActionBar', () => {
  it('closed renders hidden and inert', () => {
    const w = mountBar()
    expect(w.attributes('hidden')).toBeDefined()
    expect(w.attributes('inert')).toBeDefined()
  })

  it('open shows the unsaved message', () => {
    const w = mountBar({ modelValue: true })
    expect(w.attributes('hidden')).toBeUndefined()
    expect(w.attributes('inert')).toBeUndefined()
    expect(w.get('[data-part="message"]').text()).toBe('You have unsaved changes')
  })

  it('bulk shows "{n} selected" from count', () => {
    expect(mountBar({ modelValue: true, variant: 'bulk', count: 3 }).get('[data-part="message"]').text()).toBe('3 selected')
  })

  it('count 0 in bulk still renders "0 selected" without NaN', () => {
    expect(mountBar({ modelValue: true, variant: 'bulk' }).get('[data-part="message"]').text()).toBe('0 selected')
    expect(mountBar({ modelValue: true, variant: 'bulk', count: Number.NaN }).get('[data-part="message"]').text()).toBe('0 selected')
  })

  it('message prop wins, and the default slot wins over both', () => {
    expect(mountBar({ modelValue: true, message: 'Draft not saved' }).get('[data-part="message"]').text()).toBe('Draft not saved')
    expect(mountBar({ modelValue: true, message: 'x' }, { default: 'Custom' }).get('[data-part="message"]').text()).toBe('Custom')
  })

  it('renders the actions slot', () => {
    const w = mountBar({ modelValue: true }, { actions: '<button type="button">Save</button>' })
    expect(w.get('[data-part="actions"] button').text()).toBe('Save')
  })

  it('the message is a polite status region', () => {
    const message = mountBar({ modelValue: true }).get('[data-part="message"]')
    expect(message.attributes('role')).toBe('status')
    expect(message.attributes('aria-live')).toBe('polite')
  })

  it('does not move focus when it opens and ignores Escape', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    const w = mountBar({ modelValue: false }, { actions: '<button type="button">Save</button>' })
    await w.setProps({ modelValue: true })
    expect(document.activeElement).toBe(outside)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('matches its contract', () => {
    expectContract(IActionBar, 'action-bar')
  })

  it('publishes the height it takes and hands the focus back when it closes', async () => {
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.isConnected && !this.hidden ? 60 : 0
    })
    document.body.innerHTML = ''
    const outside = document.createElement('button')
    document.body.append(outside)
    const w = mountBar({ modelValue: true }, { actions: '<button type="button">Save</button>' })
    expect(document.documentElement.style.getPropertyValue('--ispa-action-bar-offset')).toBe('72px')
    outside.focus()
    w.get<HTMLButtonElement>('[data-part="actions"] button').element.focus()
    await w.setProps({ modelValue: false })
    expect(document.activeElement).toBe(outside)
    w.unmount()
    expect(document.documentElement.style.getPropertyValue('--ispa-action-bar-offset')).toBe('')
    height.mockRestore()
    outside.remove()
  })
})
