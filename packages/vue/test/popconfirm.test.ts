import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IButton, IPopconfirm, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountPop(template: string, setup: () => Record<string, unknown> = () => ({}), options: Record<string, unknown> = {}) {
  const w = mount({ components: { IPopconfirm, IButton }, setup, template }, { attachTo: document.body, global: { plugins: [[IspaElement, options]] } })
  wrappers.push(w)
  return w
}
const panel = () => document.body.querySelector<HTMLElement>('.i-popconfirm')
const part = (name: string) => panel()!.querySelector<HTMLElement>(`[data-part="${name}"]`)!

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

describe('IPopconfirm', () => {
  it('opens beside the trigger on click, with the focus on Cancel when destructive', async () => {
    const w = mountPop(`<IPopconfirm title="Delete this tag?" description="Posts keep their other tags." ok-text="Delete" cancel-text="Keep" ok-type="danger"><button type="button" id="t">Delete</button></IPopconfirm>`)
    const trigger = w.get('#t')
    // No element is added around the trigger.
    expect(trigger.element.parentElement!.hasAttribute('data-v-app')).toBe(true)
    expect(trigger.attributes('aria-haspopup')).toBe('dialog')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(panel()).toBeNull()

    await trigger.trigger('click')
    await flushPromises()
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(panel()!.getAttribute('role')).toBe('dialog')
    expect(document.getElementById(panel()!.getAttribute('aria-labelledby')!)!.textContent).toBe('Delete this tag?')
    expect(part('description').textContent).toBe('Posts keep their other tags.')
    expect(part('ok').textContent!.trim()).toBe('Delete')
    expect(part('cancel').textContent!.trim()).toBe('Keep')
    expect(document.activeElement).toBe(part('cancel'))
  })

  it('a rejected confirm keeps the panel open', async () => {
    const onConfirm = vi.fn(() => Promise.reject(new Error('no')))
    const w = mountPop(`<IPopconfirm title="Sure?" @confirm="onConfirm"><button type="button" id="t">Go</button></IPopconfirm>`, () => ({ onConfirm }))
    await w.get('#t').trigger('click')
    await flushPromises()
    part('ok').click()
    await flushPromises()
    expect(panel()).not.toBeNull()
    expect(part('ok').getAttribute('aria-busy')).not.toBe('true')
  })

  it('popconfirm Enter confirms', async () => {
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()
    const w = mountPop(`<IPopconfirm title="Sure?" @confirm="onConfirm" @open-change="onOpenChange"><button type="button" id="t">Go</button></IPopconfirm>`, () => ({ onConfirm, onOpenChange }))
    await w.get('#t').trigger('click')
    await flushPromises()
    // The focus is on OK, a native button: Enter clicks it.
    expect(document.activeElement).toBe(part('ok'))
    part('ok').click()
    await flushPromises()
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(panel()).toBeNull()
    expect(onOpenChange.mock.calls.map((c) => c[0])).toEqual([true, false])
    expect(document.activeElement).toBe(w.get('#t').element)
  })

  it('popconfirm Esc closes and restores focus', async () => {
    const onCancel = vi.fn()
    const onConfirm = vi.fn()
    const w = mountPop(`<IPopconfirm title="Sure?" @confirm="onConfirm" @cancel="onCancel"><button type="button" id="t">Go</button></IPopconfirm>`, () => ({ onConfirm, onCancel }))
    const trigger = w.get<HTMLElement>('#t')
    trigger.element.focus()
    await trigger.trigger('click')
    await flushPromises()
    part('ok').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(trigger.element)
    // Escape only closes; the Cancel button is what emits cancel.
    expect(onCancel).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()

    await trigger.trigger('click')
    await flushPromises()
    part('cancel').click()
    await flushPromises()
    expect(onCancel).toHaveBeenCalledOnce()
    expect(panel()).toBeNull()
  })

  it('keeps OK busy while the confirm listener is pending', async () => {
    let finish: () => void = () => {}
    const onConfirm = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
    const w = mountPop(`<IPopconfirm title="Rotate the secret?" :ok-button-props="{ danger: true }" @confirm="onConfirm"><button type="button" id="t">Rotate</button></IPopconfirm>`, () => ({ onConfirm }))
    await w.get('#t').trigger('click')
    await flushPromises()
    part('ok').click()
    await flushPromises()
    expect(part('ok').getAttribute('aria-busy')).toBe('true')
    expect(panel()).not.toBeNull()
    finish()
    await flushPromises()
    expect(panel()).toBeNull()
  })

  it('closes on a click outside, keeps the focus inside on Tab, and does nothing when disabled', async () => {
    const w = mountPop(
      `<IPopconfirm title="Sure?"><button type="button" id="t">Go</button></IPopconfirm>
       <IPopconfirm title="Never" disabled><button type="button" id="d">Off</button></IPopconfirm>
       <button type="button" id="outside">Elsewhere</button>`,
    )
    await w.get('#d').trigger('click')
    await flushPromises()
    expect(panel()).toBeNull()

    await w.get('#t').trigger('click')
    await flushPromises()
    // Tab from OK (the last button) goes to Cancel; Shift+Tab from Cancel goes to OK.
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    part('ok').dispatchEvent(tab)
    expect(tab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(part('cancel'))
    part('cancel').dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(part('ok'))

    w.get('#outside').element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(panel()).toBeNull()
  })

  it('takes the button labels from t, and matches its contract', async () => {
    const w = mountPop(`<IPopconfirm title="Xoá?"><button type="button" id="t">Xoá</button></IPopconfirm>`, () => ({}), {
      t: (key: string, fallback: string) => ({ 'ispa.popconfirm.ok': 'Đồng ý', 'ispa.popconfirm.cancel': 'Huỷ' })[key] ?? fallback,
    })
    await w.get('#t').trigger('click')
    await flushPromises()
    expect(part('ok').textContent!.trim()).toBe('Đồng ý')
    expect(part('cancel').textContent!.trim()).toBe('Huỷ')
    expectContract(IPopconfirm, 'popconfirm')
  })

  it('uses Escape up, so a dialog around it stays open; with a disabled OK the panel has the focus', async () => {
    const w = mountPop(`<IPopconfirm title="Sure?" :ok-button-props="{ disabled: true }"><button type="button" id="t">Go</button></IPopconfirm>`)
    await w.get('#t').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(panel())
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    panel()!.dispatchEvent(event)
    await flushPromises()
    expect(event.defaultPrevented).toBe(true)
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(w.get('#t').element)
  })

  it('does not take the focus back when it was closed while the confirm was pending', async () => {
    let finish: () => void = () => {}
    const w = mountPop(`<div><IPopconfirm title="Sure?" @confirm="onConfirm"><button type="button" id="t">Go</button></IPopconfirm><input id="other"></div>`, () => ({ onConfirm: () => new Promise<void>((resolve) => (finish = resolve)) }))
    await w.get('#t').trigger('click')
    await flushPromises()
    part('ok').click()
    await flushPromises()
    const other = document.getElementById('other')!
    other.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    other.focus()
    await flushPromises()
    finish()
    await flushPromises()
    expect(document.activeElement).toBe(other)
  })

  describe('an answer that comes after the panel was closed and opened again', () => {
    /** Presses OK, closes with Escape and opens again. `settle` holds the promise of each OK, the oldest first. */
    async function reopened() {
      const settle: Array<{ resolve: () => void; reject: (reason: Error) => void }> = []
      const onConfirm = vi.fn(() => new Promise<void>((resolve, reject) => settle.push({ resolve, reject })))
      const onOpenChange = vi.fn()
      const w = mountPop(`<IPopconfirm title="Sure?" @confirm="onConfirm" @open-change="onOpenChange"><button type="button" id="t">Go</button></IPopconfirm>`, () => ({ onConfirm, onOpenChange }))
      await w.get('#t').trigger('click')
      await flushPromises()
      part('ok').click()
      await flushPromises()
      panel()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await flushPromises()
      expect(panel()).toBeNull()
      await w.get('#t').trigger('click')
      await flushPromises()
      return { settle, onConfirm, onOpenChange }
    }

    it.each(['resolve', 'reject'] as const)('leaves the new panel open, with its focus and without an event (%s)', async (how) => {
      const { settle, onConfirm, onOpenChange } = await reopened()
      panel()!.focus()
      settle[0]![how](new Error('no'))
      await flushPromises()
      expect(panel()).not.toBeNull()
      expect(document.activeElement).toBe(panel())
      expect(part('ok').getAttribute('aria-busy')).not.toBe('true')
      expect(onOpenChange.mock.calls.map((c) => c[0])).toEqual([true, false, true])
      expect(onConfirm).toHaveBeenCalledTimes(1)
    })

    it.each(['resolve', 'reject'] as const)('does not end the wait of the new panel (%s)', async (how) => {
      const { settle, onOpenChange } = await reopened()
      part('ok').click()
      await flushPromises()
      panel()!.focus()
      settle[0]![how](new Error('no'))
      await flushPromises()
      expect(panel()).not.toBeNull()
      expect(document.activeElement).toBe(panel())
      expect(part('ok').getAttribute('aria-busy')).toBe('true')
      expect(onOpenChange.mock.calls.map((c) => c[0])).toEqual([true, false, true])
      settle[1]!.resolve()
      await flushPromises()
      expect(panel()).toBeNull()
    })
  })

  it('after a rejection the next OK asks again and closes when it fulfils', async () => {
    const settle: Array<{ resolve: () => void; reject: (reason: Error) => void }> = []
    const onConfirm = vi.fn(() => new Promise<void>((resolve, reject) => settle.push({ resolve, reject })))
    const w = mountPop(`<IPopconfirm title="Sure?" @confirm="onConfirm"><button type="button" id="t">Go</button></IPopconfirm>`, () => ({ onConfirm }))
    await w.get('#t').trigger('click')
    await flushPromises()
    part('ok').click()
    await flushPromises()
    settle[0]!.reject(new Error('no'))
    await flushPromises()
    expect(document.activeElement).toBe(part('ok'))
    part('ok').click()
    await flushPromises()
    expect(onConfirm).toHaveBeenCalledTimes(2)
    settle[1]!.resolve()
    await flushPromises()
    expect(panel()).toBeNull()
  })
})
