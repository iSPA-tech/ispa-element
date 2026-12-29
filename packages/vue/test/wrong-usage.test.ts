import { mount } from '@vue/test-utils'
import { defineComponent, h, resolveComponent } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IButton, IspaElement } from '../src/index.ts'

// What a wrong use does today. Variant, size and shape are typed as strings, so nothing stops these at build time; the
// cases pin the fallbacks that the troubleshooting page describes. A change here is a change of behaviour for pages that
// pass such values, and needs a migration note.
describe('wrong uses of IButton', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  afterEach(() => warn.mockClear())
  const button = (props: Record<string, unknown>, attrs: Record<string, unknown> = {}) => mount(IButton, { props, attrs, slots: { default: 'Save' } })

  it('an unknown variant renders as gray, without a warning', () => {
    expect(button({ variant: 'nonsense' }).classes()).toEqual(button({ variant: 'gray' }).classes())
    expect(warn).not.toHaveBeenCalled()
  })

  it('an unknown size renders as the base size, without a warning', () => {
    for (const size of ['small', 'large', 'xl']) expect(button({ size }).classes()).toEqual(button({ size: 'base' }).classes())
    expect(warn).not.toHaveBeenCalled()
  })

  it('`type="primary"` is not a prop: the look stays default and the value never reaches the native type', () => {
    const wrong = button({}, { type: 'primary' })
    expect(wrong.classes()).toEqual(button({}).classes())
    expect(wrong.classes()).not.toEqual(button({ variant: 'primary' }).classes())
    expect(wrong.attributes('type')).not.toBe('primary')
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('a tag that is not registered', () => {
  const page = (tag: string) => defineComponent({ render: () => h(resolveComponent(tag) as string, null, () => 'Save') })

  it('a misspelt tag renders as an unknown element, and Vue warns in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(page('i-buton'), { global: { plugins: [IspaElement] } })
    expect(wrapper.html()).toBe('<i-buton>Save</i-buton>')
    expect(String(warn.mock.calls[0]?.[0])).toContain('Failed to resolve component: i-buton')
    warn.mockRestore()
  })

  it('without the plugin, `<i-button>` is an unknown element too', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(mount(page('i-button')).html()).toBe('<i-button>Save</i-button>')
    expect(String(warn.mock.calls[0]?.[0])).toContain('Failed to resolve component: i-button')
    warn.mockRestore()
  })

  it('with the plugin, `<i-button>` is the button', () => {
    expect(mount(page('i-button'), { global: { plugins: [IspaElement] } }).element.tagName).toBe('BUTTON')
  })
})
