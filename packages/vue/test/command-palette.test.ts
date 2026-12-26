import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ICommandPalette, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

// jsdom has no modal dialogs: the two methods the component calls are stood in for.
beforeAll(() => {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal?: () => void; close?: () => void }
  proto.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  proto.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})
enableAutoUnmount(afterEach)
afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
})

const items = [
  { id: 'home', label: 'Home', group: 'Pages' },
  { id: 'billing', label: 'Billing', group: 'Account', keywords: ['invoice'] },
  { id: 'train', label: 'Đào tạo', group: 'Pages', hint: 'Training' },
  { id: 'logout', label: 'Sign out' },
]
const mountP = (props: Record<string, unknown> = {}) =>
  mount(ICommandPalette, { props: { items, modelValue: true, ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })
const input = (w: ReturnType<typeof mountP>) => w.get('input[role="combobox"]')
const options = (w: ReturnType<typeof mountP>) => w.findAll('[role="option"]')
const press = (key: string, init: KeyboardEventInit = {}) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))

describe('ICommandPalette', () => {
  it('opens with the hotkey and focuses the input', async () => {
    const w = mountP({ modelValue: false })
    expect(w.get('dialog').attributes('open')).toBeUndefined()
    press('k', { ctrlKey: true })
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue')![0]).toEqual([true])
    await w.setProps({ modelValue: true })
    await nextTick()
    expect(w.get('dialog').attributes('open')).toBeDefined()
    expect(document.activeElement).toBe(input(w).element)
  })

  it('the hotkey also closes it', async () => {
    const w = mountP()
    press('k', { metaKey: true })
    await nextTick()
    expect(w.emitted('update:modelValue')![0]).toEqual([false])
  })

  it('typing filters and updates aria-activedescendant', async () => {
    const w = mountP()
    await nextTick()
    expect(options(w)).toHaveLength(4)
    await input(w).setValue('dao')
    expect(options(w)).toHaveLength(1)
    expect(options(w)[0]!.text()).toContain('Đào tạo')
    expect(input(w).attributes('aria-activedescendant')).toBe(options(w)[0]!.attributes('id'))
    expect(options(w)[0]!.attributes('aria-selected')).toBe('true')
  })

  it('exposes the combobox and listbox relationship', async () => {
    const w = mountP()
    await nextTick()
    const list = w.get('[role="listbox"]')
    expect(input(w).attributes('aria-expanded')).toBe('true')
    expect(input(w).attributes('aria-controls')).toBe(list.attributes('id'))
  })

  it('ArrowDown wraps, ArrowUp wraps back', async () => {
    const w = mountP()
    await nextTick()
    const first = options(w)[0]!.attributes('id')
    for (let i = 0; i < 4; i++) await input(w).trigger('keydown', { key: 'ArrowDown' })
    expect(input(w).attributes('aria-activedescendant')).toBe(first)
    await input(w).trigger('keydown', { key: 'ArrowUp' })
    expect(input(w).attributes('aria-activedescendant')).toBe(options(w)[3]!.attributes('id'))
  })

  it('Enter emits select and closes', async () => {
    const w = mountP()
    await nextTick()
    await input(w).trigger('keydown', { key: 'ArrowDown' })
    await input(w).trigger('keydown', { key: 'Enter' })
    expect((w.emitted('select')![0]![0] as { id: string }).id).toBe('train')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual([false])
  })

  it('clicking a result selects it', async () => {
    const w = mountP()
    await nextTick()
    await options(w)[3]!.trigger('click')
    expect((w.emitted('select')![0]![0] as { id: string }).id).toBe('logout')
  })

  it('Escape closes and returns focus to the previous element', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    const w = mountP({ modelValue: false })
    await w.setProps({ modelValue: true })
    await nextTick()
    expect(document.activeElement).toBe(input(w).element)
    await w.get('dialog').trigger('cancel')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual([false])
    await w.setProps({ modelValue: false })
    await nextTick()
    expect(document.activeElement).toBe(outside)
  })

  it('empty result shows the empty text', async () => {
    const w = mountP()
    await input(w).setValue('zzzz')
    expect(options(w)).toHaveLength(0)
    expect(w.text()).toContain('No results')
    expect(mountP({ items: [] }).text()).toContain('No results')
  })

  it('groups render in first-seen order, ungrouped items last seen where they appear', async () => {
    const w = mountP()
    await nextTick()
    const groups = w.findAll('[role="group"]')
    expect(groups.map((g) => g.attributes('aria-label'))).toEqual(['Pages', 'Account'])
    expect(groups[0]!.findAll('[role="option"]').map((o) => o.text())).toEqual([expect.stringContaining('Home'), expect.stringContaining('Đào tạo')])
    // Arrow keys follow the order on screen, so the second result is "Đào tạo".
    await input(w).trigger('keydown', { key: 'ArrowDown' })
    expect(options(w)[1]!.attributes('aria-selected')).toBe('true')
    expect(options(w)[1]!.text()).toContain('Đào tạo')
  })

  it('hotkey empty string registers nothing', () => {
    const add = vi.spyOn(document, 'addEventListener')
    mountP({ hotkey: '' })
    expect(add.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(0)
    add.mockRestore()
  })

  it('listener removed on unmount', () => {
    const remove = vi.spyOn(document, 'removeEventListener')
    const w = mountP()
    w.unmount()
    expect(remove.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1)
    remove.mockRestore()
  })

  it('a bare-key hotkey is ignored while typing in a field', async () => {
    const field = document.createElement('input')
    document.body.append(field)
    const w = mountP({ modelValue: false, hotkey: '/' })
    field.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }))
    expect(w.emitted('update:modelValue')).toBeUndefined()
    press('/')
    expect(w.emitted('update:modelValue')![0]).toEqual([true])
  })

  it('matches its contract', () => {
    expectContract(ICommandPalette, 'command-palette')
  })

  it('scrolls the active result into view', async () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    const w = mountP()
    await nextTick()
    await input(w).trigger('keydown', { key: 'ArrowDown' })
    await nextTick()
    expect(scroll.mock.contexts.at(-1)).toBe(options(w)[1]!.element)
    expect(scroll).toHaveBeenLastCalledWith({ block: 'nearest' })
  })

  it('does not follow an address that runs code', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { assign })
    const w = mountP({ items: [{ id: 'bad', label: 'Bad', href: 'java\nscript:alert(1)' }, { id: 'ok', label: 'Ok', href: '/posts' }] })
    await nextTick()
    await options(w)[0]!.trigger('click')
    expect(w.emitted('select')).toHaveLength(1)
    expect(assign).not.toHaveBeenCalled()
    await options(w)[1]!.trigger('click')
    expect(assign).toHaveBeenCalledWith('/posts')
    vi.unstubAllGlobals()
  })

  it('leaves Enter to the input method while it composes, and filters as it composes', async () => {
    const w = mountP()
    await nextTick()
    const el = input(w).element as HTMLInputElement
    el.value = 'dao'
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    el.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(options(w)).toHaveLength(1)
    await input(w).trigger('keydown', { key: 'Enter', isComposing: true })
    expect(w.emitted('select')).toBeUndefined()
    await input(w).trigger('keydown', { key: 'Enter' })
    expect(w.emitted('select')).toHaveLength(1)
  })

  it('draws the icon of an item', async () => {
    const w = mount(ICommandPalette, {
      props: { modelValue: true, items: [{ id: 'a', label: 'A', icon: 'home' }] },
      attachTo: document.body,
      global: { plugins: [[IspaElement, { icons: { home: 'M0 0h24v24H0z' } }]] },
    })
    await nextTick()
    expect(options(w)[0]!.find('[data-part="icon"]').exists()).toBe(true)
  })
})
