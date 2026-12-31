import Alpine from 'alpinejs'
import './dialog-polyfill.ts'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { notificationQueue, notify, notifyMagic } from '../src/notification.ts'
import { flush, mount } from './alpine.ts'
import { confirmDialog } from '../src/confirm.ts'

Alpine.magic('ispaNotify', () => notifyMagic)

afterEach(() => {
  notificationQueue().clear()
  document.body.innerHTML = ''
  delete document.documentElement.dataset.ispaStrings
})

const items = () => Array.from(document.querySelectorAll<HTMLElement>('[data-part="notification"]'))
const titles = () => items().map((el) => el.querySelector('[data-part="title"]')!.textContent)

describe('notify', () => {
  it('raises notifications with a type icon, a title and a description, and announces them', async () => {
    notify.success({ message: 'Backup finished', description: 'Saved 214 files.', duration: 0 })
    notify.error({ message: 'Payment failed', duration: 0 })
    await flush()
    expect(items().map((el) => el.dataset.type)).toEqual(['success', 'danger'])
    expect(items()[0]!.querySelector('[data-part="description"]')!.textContent).toBe('Saved 214 files.')
    expect(items()[1]!.querySelector('[data-part="description"]')).toBeNull()
    expect(items()[0]!.querySelector('svg path')!.getAttribute('d')).toMatch(/^M10 18a8 8/)
    expect(document.querySelector('[aria-live="polite"]')!.textContent).toBe('Backup finished. Saved 214 files.')
    expect(document.querySelector('[aria-live="assertive"]')!.textContent).toBe('Payment failed')
  })

  it('$ispaNotify stacks and closes by key', async () => {
    const host = await mount(`
      <div x-data>
        <button type="button" id="one" x-on:click="$ispaNotify.info({ message: 'First', key: 'one', duration: 0 })">One</button>
        <button type="button" id="two" x-on:click="$ispaNotify.warning({ message: 'Second', key: 'two', duration: 0 })">Two</button>
        <button type="button" id="again" x-on:click="$ispaNotify.success({ message: 'First, done', key: 'one', duration: 0 })">Again</button>
        <button type="button" id="close" x-on:click="$ispaNotify.dismiss('one')">Close</button>
      </div>`)
    const click = (id: string) => host.querySelector<HTMLElement>(`#${id}`)!.click()
    click('one')
    click('two')
    await flush()
    expect(titles()).toEqual(['First', 'Second'])
    // The same key replaces in place, it does not stack a third one.
    click('again')
    await flush()
    expect(titles()).toEqual(['First, done', 'Second'])
    expect(items()[0]!.dataset.type).toBe('success')
    click('close')
    await flush()
    expect(titles()).toEqual(['Second'])
    // dismiss() with no key empties the stack.
    notify.dismiss()
    await flush()
    expect(items()).toHaveLength(0)
  })

  it('has a dismiss button with the string of the page, and Escape dismisses the focused one', async () => {
    document.documentElement.dataset.ispaStrings = JSON.stringify({ 'notification.dismiss': 'Đóng' })
    notify.info({ message: 'One', duration: 0 })
    notify.info({ message: 'Two', duration: 0 })
    await flush()
    const dismiss = items()[0]!.querySelector<HTMLElement>('[data-part="dismiss"]')!
    expect(dismiss.getAttribute('aria-label')).toBe('Đóng')
    dismiss.click()
    await flush()
    expect(titles()).toEqual(['Two'])
    items()[0]!.querySelector<HTMLElement>('[data-part="dismiss"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flush()
    expect(items()).toHaveLength(0)
  })

  it('leaves by itself after the duration and pauses while the pointer is on it', async () => {
    // "Held" has a long enough life to be reached by the pointer on a busy machine, and is then held past it.
    notify.info({ message: 'Short', duration: 0.12 })
    notify.info({ message: 'Held', duration: 0.6 })
    await flush()
    items().at(-1)!.dispatchEvent(new PointerEvent('pointerenter'))
    await new Promise((resolve) => setTimeout(resolve, 750))
    expect(titles()).toEqual(['Held'])
    items()[0]!.dispatchEvent(new PointerEvent('pointerleave'))
    await vi.waitFor(() => expect(items()).toHaveLength(0), { timeout: 3000 })
  })

  it('makes the host again when the page was replaced under it', async () => {
    notify.info({ message: 'One', duration: 0 })
    await flush()
    document.body.innerHTML = ''
    notify.info({ message: 'Two', duration: 0 })
    await flush()
    expect(titles()).toEqual(['One', 'Two'])
  })

  it('moves into the modal dialog on top and back, also when the dialog leaves the page', async () => {
    notify.info({ message: 'First', duration: 0 })
    await flush()
    const el = document.querySelector<HTMLElement>('.i-notification')!
    const home = el.parentNode
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    dialog.setAttribute('open', '')
    await flush()
    expect(el.parentNode).toBe(dialog)
    notify.error({ message: 'Could not save', duration: 0 })
    await flush()
    expect(dialog.querySelectorAll('[data-part="notification"]').length).toBeGreaterThan(0)
    dialog.removeAttribute('open')
    await flush()
    expect(el.parentNode).toBe(home)
    // `$ispaConfirm` removes its dialog in the same moment it closes.
    const answer = confirmDialog({ content: 'Sure?' })
    await flush()
    expect(el.closest('dialog')).not.toBeNull()
    document.querySelector<HTMLElement>('.i-confirm [data-part="cancel"]')!.click()
    await answer
    await flush()
    expect(el.parentNode).toBe(home)
    notify.info({ message: 'Still here', duration: 0 })
    await flush()
    expect(el.textContent).toContain('Still here')
  })

  it('a notification replaced by key while it holds the focus keeps it', async () => {
    notify.info({ message: 'Deleted', key: 'k', duration: 0 })
    await flush()
    items()[0]!.querySelector<HTMLElement>('[data-part="dismiss"]')!.focus()
    notify.success({ message: 'Restored', key: 'k', duration: 0 })
    await flush()
    expect(titles()).toEqual(['Restored'])
    expect(items()[0]!.contains(document.activeElement)).toBe(true)
  })
})
