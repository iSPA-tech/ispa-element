import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { INotification, notification } from '../src/index.ts'
import { expectContract } from './contract.ts'

const hosts: Array<{ unmount(): void }> = []
const mountHost = () => {
  const w = mount(INotification, { attachTo: document.body })
  hosts.push(w)
  return w
}
type Host = ReturnType<typeof mountHost>
const items = (w: Host) => w.findAll('[data-part="notification"]')
const titles = (w: Host) => items(w).map((n) => n.get('[data-part="title"]').text())

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  for (const host of hosts.splice(0)) host.unmount()
  notification.destroy()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('notification and INotification', () => {
  it('queues before host mounts', async () => {
    notification.error({ message: 'Session expired', description: 'Sign in again.' })
    vi.advanceTimersByTime(60_000)
    const w = mountHost()
    await flushPromises()
    expect(titles(w)).toEqual(['Session expired'])
    // Its 4.5 seconds start now.
    vi.advanceTimersByTime(4499)
    await flushPromises()
    expect(items(w)).toHaveLength(1)
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(items(w)).toHaveLength(0)
  })

  it('key replaces in place', async () => {
    const w = mountHost()
    notification.info({ message: 'First', duration: 0 })
    notification.open({ message: 'Publishing', key: 'publish', duration: 0 })
    notification.info({ message: 'Last', duration: 0 })
    await flushPromises()
    notification.success({ message: 'Published', description: 'The post is live.', key: 'publish' })
    await flushPromises()
    // Same place in the stack, new content, and now it has a timer.
    expect(titles(w)).toEqual(['First', 'Published', 'Last'])
    expect(items(w)[1]!.attributes('data-type')).toBe('success')
    expect(items(w)[1]!.get('[data-part="description"]').text()).toBe('The post is live.')
    vi.advanceTimersByTime(4500)
    await flushPromises()
    expect(titles(w)).toEqual(['First', 'Last'])
  })

  it('notification placement and close by key', async () => {
    const w = mountHost()
    notification.info({ message: 'Default corner', duration: 0 })
    notification.warning({ message: 'Bottom left', placement: 'bottomLeft', key: 'bl', duration: 0 })
    notification.open({ message: 'Top', placement: 'top', duration: 0 })
    await flushPromises()
    const stacks = Object.fromEntries(w.findAll('[data-part="stack"]').map((s) => [s.attributes('data-placement'), s.findAll('[data-part="title"]').map((t) => t.text())]))
    expect(stacks).toEqual({ topRight: ['Default corner'], bottomLeft: ['Bottom left'], top: ['Top'] })

    notification.close('bl')
    await flushPromises()
    // Stacks render in a fixed order: top before topRight.
    expect(titles(w)).toEqual(['Top', 'Default corner'])
    notification.destroy()
    await flushPromises()
    expect(items(w)).toHaveLength(0)
  })

  it('renders an action, VNode content, and calls onClose once', async () => {
    const w = mountHost()
    const onClose = vi.fn()
    const act = vi.fn()
    notification.open({
      message: h('strong', 'Unlinked'),
      description: 'Fix the name, then search again.',
      btn: () => h('button', { type: 'button', 'data-testid': 'act', onClick: act }, 'Open'),
      duration: 0,
      onClose,
    })
    await flushPromises()
    expect(items(w)[0]!.get('[data-part="title"] strong').text()).toBe('Unlinked')
    await w.get('[data-testid="act"]').trigger('click')
    expect(act).toHaveBeenCalledOnce()
    await items(w)[0]!.get('[data-part="dismiss"]').trigger('click')
    expect(items(w)).toHaveLength(0)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('announces title and description, errors assertively', async () => {
    const w = mountHost()
    notification.success({ message: 'Saved', description: 'All changes are stored.', duration: 0 })
    notification.error({ message: 'Failed', duration: 0 })
    await flushPromises()
    expect(w.get('[data-part="announcer"][aria-live="polite"]').text()).toBe('Saved. All changes are stored.')
    expect(w.get('[data-part="announcer"][aria-live="assertive"]').text()).toBe('Failed')
  })

  it('pauses on hover, and Escape dismisses the focused one and moves the focus on', async () => {
    const w = mountHost()
    notification.info({ message: 'One', duration: 2 })
    notification.info({ message: 'Two', duration: 0 })
    await flushPromises()
    await items(w)[0]!.trigger('mouseenter')
    vi.advanceTimersByTime(10_000)
    await flushPromises()
    expect(titles(w)).toEqual(['One', 'Two'])

    const dismiss = items(w)[0]!.get<HTMLElement>('[data-part="dismiss"]')
    dismiss.element.focus()
    await dismiss.trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(titles(w)).toEqual(['Two'])
    expect(document.activeElement).toBe(items(w)[0]!.get('[data-part="dismiss"]').element)
  })

  it('notification matches its contract', () => {
    expectContract(INotification, 'notification')
  })

  it('moves into the modal dialog on top, where it can be used, and back', async () => {
    const w = mountHost()
    const el = document.querySelector<HTMLElement>('.i-notification')!
    const home = el.parentNode
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    dialog.setAttribute('open', '')
    await vi.waitFor(() => expect(el.parentNode).toBe(dialog))
    notification.error({ message: 'Could not save', duration: 0 })
    await flushPromises()
    expect(dialog.querySelectorAll('[data-part="notification"]')).toHaveLength(1)
    // Escape on it is for the message, not for the dialog.
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    dialog.querySelector('[data-part="notification"]')!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    // The dialog leaves the page with the host in it: the host comes back all the same.
    dialog.removeAttribute('open')
    dialog.remove()
    await vi.waitFor(() => expect(el.parentNode).toBe(home))
    expect(w.exists()).toBe(true)
  })
})
