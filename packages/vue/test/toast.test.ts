import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { IspaElement, IToast, message, useToast } from '../src/index.ts'
import { expectContract } from './contract.ts'

// Hosts are unmounted after each test: a host left mounted stays subscribed and keeps the queue's timers running.
const hosts: Array<{ unmount(): void }> = []
const mountHost = (options: Record<string, unknown> = {}) => {
  const w = mount(IToast, { attachTo: document.body, ...options })
  hosts.push(w)
  return w
}
const toasts = (w: ReturnType<typeof mountHost>) => w.findAll('[data-part="toast"]')
const texts = (w: ReturnType<typeof mountHost>) => toasts(w).map((t) => t.get('[data-part="content"]').text())

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  for (const host of hosts.splice(0)) host.unmount()
  message.destroy()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('message and IToast', () => {
  it('queues before host mounts', async () => {
    // A router guard reports an error before the application shell exists.
    message.error('Session expired')
    vi.advanceTimersByTime(60_000)
    const w = mountHost()
    await flushPromises()
    expect(texts(w)).toEqual(['Session expired'])
    // An error stays until it is dismissed.
    vi.advanceTimersByTime(60_000)
    await flushPromises()
    expect(texts(w)).toEqual(['Session expired'])
  })

  it('a sticky error counts toward the limit and the others wait for a place', async () => {
    const w = mountHost()
    message.error('Failed')
    for (let n = 1; n <= 3; n++) message.success(`Saved ${n}`)
    await flushPromises()
    expect(texts(w)).toEqual(['Failed', 'Saved 1', 'Saved 2'])
  })

  it('publishes the height of the messages for the notification stacks', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(80)
    mountHost()
    message.success('Saved')
    await flushPromises()
    expect(document.documentElement.style.getPropertyValue('--ispa-toast-block')).toBe('64px')
    message.destroy()
    await flushPromises()
    expect(document.documentElement.style.getPropertyValue('--ispa-toast-block')).toBe('')
    vi.restoreAllMocks()
  })

  it('message signature matches the 0.x one', async () => {
    const w = mountHost()
    const close = message.success('Saved', 2)
    expect(typeof close).toBe('function')
    await flushPromises()
    expect(texts(w)).toEqual(['Saved'])
    close()
    await flushPromises()
    expect(toasts(w)).toHaveLength(0)

    // (content, duration) with the duration in seconds; the default is 3.
    message.info('Two seconds', 2)
    message.warning('Default')
    await flushPromises()
    vi.advanceTimersByTime(2000)
    await flushPromises()
    expect(texts(w)).toEqual(['Default'])
    vi.advanceTimersByTime(1000)
    await flushPromises()
    expect(toasts(w)).toHaveLength(0)

    // Every method exists and marks its variant (three at once, then the two that waited).
    message.success('s', 0)
    message.error('e', 0)
    message.warning('w', 0)
    message.info('i', 0)
    message.loading('l', 0)
    await flushPromises()
    const variants = () => toasts(w).map((t) => t.attributes('data-variant'))
    expect(variants()).toEqual(['success', 'danger', 'warning'])
    for (const dismiss of w.findAll('[data-part="dismiss"]').slice(0, 2)) await dismiss.trigger('click')
    await flushPromises()
    expect(variants()).toEqual(['warning', 'info', 'loading'])
  })

  it('key replaces in place, and onClose is called when a message leaves', async () => {
    const w = mountHost()
    const onClose = vi.fn()
    // The 0.x pattern: a loading message with no timer, then its result under the same key.
    message.loading({ content: 'Saving', key: 'save', duration: 0 })
    message.info('Something else', 0)
    await flushPromises()
    message.success({ content: 'Saved', key: 'save', onClose })
    await flushPromises()
    expect(texts(w)).toEqual(['Saved', 'Something else'])
    expect(toasts(w)[0]!.attributes('data-variant')).toBe('success')
    vi.advanceTimersByTime(3000)
    await flushPromises()
    expect(texts(w)).toEqual(['Something else'])
    expect(onClose).toHaveBeenCalledOnce()

    // onClose as the third argument, and as the second one.
    const third = vi.fn()
    const second = vi.fn()
    message.warning('Third', 1, third)
    message.info('Second', second)
    vi.advanceTimersByTime(3000)
    await flushPromises()
    expect(third).toHaveBeenCalledOnce()
    expect(second).toHaveBeenCalledOnce()
  })

  it('accepts the 0.x object form, replaces by key and destroys by key', async () => {
    const w = mountHost()
    message.loading({ content: 'Publishing', key: 'publish', duration: 0 })
    message.info('Other', 0)
    await flushPromises()
    message.success({ content: 'Published', key: 'publish', duration: 0 })
    await flushPromises()
    expect(texts(w)).toEqual(['Published', 'Other'])
    expect(toasts(w)[0]!.attributes('data-variant')).toBe('success')
    message.destroy('publish')
    await flushPromises()
    expect(texts(w)).toEqual(['Other'])
    message.destroy()
    await flushPromises()
    expect(toasts(w)).toHaveLength(0)
  })

  it('renders VNode content, for a link or an Undo button', async () => {
    const undo = vi.fn()
    const w = mountHost()
    message.success({ content: h('span', ['Tag removed ', h('button', { type: 'button', onClick: undo }, 'Undo')]), duration: 0 })
    await flushPromises()
    await w.get('[data-part="content"] button').trigger('click')
    expect(undo).toHaveBeenCalledOnce()
    expect(texts(w)).toEqual(['Tag removed Undo'])
  })

  it('danger is assertive', async () => {
    const w = mountHost()
    const polite = w.get('[data-part="announcer"][aria-live="polite"]')
    const assertive = w.get('[data-part="announcer"][aria-live="assertive"]')
    // Both regions exist before any message, which is what makes announcements reliable.
    expect(polite.attributes('role')).toBe('status')
    expect(assertive.attributes('role')).toBe('alert')
    expect(polite.classes()).toContain('sr-only')
    expect(polite.text()).toBe('')

    message.success('Saved', 0)
    await flushPromises()
    expect(polite.text()).toBe('Saved')
    expect(assertive.text()).toBe('')

    message.error('Could not save', 0)
    await flushPromises()
    expect(assertive.text()).toBe('Could not save')
    expect(polite.text()).toBe('Saved')
    // The visible messages are not live regions themselves.
    expect(toasts(w).every((t) => !t.attributes('aria-live') && !t.attributes('role'))).toBe(true)
  })

  it('pauses while the pointer is over a message or the focus is inside it', async () => {
    const w = mountHost()
    message.info('Read me', 3)
    await flushPromises()
    const toast = toasts(w)[0]!
    vi.advanceTimersByTime(2000)
    await toast.trigger('pointerenter')
    vi.advanceTimersByTime(60_000)
    await flushPromises()
    expect(texts(w)).toEqual(['Read me'])
    await toast.trigger('pointerleave')
    await toast.trigger('focusin')
    vi.advanceTimersByTime(60_000)
    await flushPromises()
    expect(texts(w)).toEqual(['Read me'])
    await toast.trigger('focusout')
    vi.advanceTimersByTime(1000)
    await flushPromises()
    expect(toasts(w)).toHaveLength(0)
  })

  it('dismisses with its button and with Escape', async () => {
    const w = mountHost()
    message.info('One', 0)
    message.info('Two', 0)
    await flushPromises()
    const button = toasts(w)[0]!.get('button[data-part="dismiss"]')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-label')).toBe('Dismiss')
    await button.trigger('click')
    await flushPromises()
    expect(texts(w)).toEqual(['Two'])
    await toasts(w)[0]!.trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(toasts(w)).toHaveLength(0)
  })

  it('dismisses on a swipe to the right on touch, and snaps back from a short one', async () => {
    const w = mountHost()
    message.info('Swipe me', 0)
    await flushPromises()
    const el = toasts(w)[0]!.element as HTMLElement
    const pointer = (type: string, x: number, pointerType = 'touch') =>
      el.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { pointerType, clientX: x, pointerId: 1 }))

    pointer('pointerdown', 100)
    pointer('pointermove', 140)
    expect(el.style.getPropertyValue('--dx')).toBe('40px')
    pointer('pointerup', 140)
    await flushPromises()
    expect(el.style.getPropertyValue('--dx')).toBe('0px')
    expect(texts(w)).toEqual(['Swipe me'])

    // A drag to the left does not move it.
    pointer('pointerdown', 100)
    pointer('pointermove', 40)
    expect(el.style.getPropertyValue('--dx')).toBe('0px')
    pointer('pointerup', 40)

    // A mouse drag is ignored.
    pointer('pointerdown', 100, 'mouse')
    pointer('pointermove', 300, 'mouse')
    pointer('pointerup', 300, 'mouse')
    await flushPromises()
    expect(texts(w)).toEqual(['Swipe me'])

    pointer('pointerdown', 100)
    pointer('pointermove', 220)
    pointer('pointerup', 220)
    await flushPromises()
    expect(toasts(w)).toHaveLength(0)
  })

  it('shows a still-capable loading ring and a variant icon', async () => {
    const w = mountHost()
    message.loading('Uploading', 0)
    message.success('Done', 0)
    await flushPromises()
    const [loading, success] = toasts(w)
    expect(loading!.get('[data-part="icon"]').classes()).toEqual(expect.arrayContaining(['animate-spin', 'motion-reduce:animate-none']))
    expect(success!.get('svg[data-part="icon"]').attributes('aria-hidden')).toBe('true')
    expect(success!.classes()).toContain('animate-slide-in')
  })

  it('shows three at once; the others wait, oldest first, and their timers start when they show', async () => {
    const w = mountHost()
    const closes = [1, 2, 3, 4, 5].map((i) => message.info(`m${i}`, i < 4 ? 0 : 2))
    await flushPromises()
    expect(texts(w)).toEqual(['m1', 'm2', 'm3'])
    vi.advanceTimersByTime(60_000)
    closes[0]!()
    await flushPromises()
    expect(texts(w)).toEqual(['m2', 'm3', 'm4'])
    vi.advanceTimersByTime(1999)
    await flushPromises()
    expect(texts(w)).toContain('m4')
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(texts(w)).toEqual(['m2', 'm3', 'm5'])
  })

  it('closes a waiting message with its own function, and calls its onClose', async () => {
    const w = mountHost()
    for (let i = 1; i <= 3; i++) message.info(`m${i}`, 0)
    const onClose = vi.fn()
    const close = message.info('m4', 0, onClose)
    message.info('m5', 0)
    close()
    expect(onClose).toHaveBeenCalledOnce()
    message.destroy()
    await flushPromises()
    expect(toasts(w)).toHaveLength(0)
  })

  it('shows two on a narrow screen and follows the width as it changes', async () => {
    let change = () => {}
    const query = { matches: true, addEventListener: (_: string, fn: () => void) => (change = fn), removeEventListener: () => {} }
    vi.stubGlobal('matchMedia', () => query)
    const w = mountHost()
    for (let i = 1; i <= 4; i++) message.info(`m${i}`, 0)
    await flushPromises()
    expect(texts(w)).toEqual(['m1', 'm2'])
    query.matches = false
    change()
    await flushPromises()
    expect(texts(w)).toEqual(['m1', 'm2', 'm3'])
    query.matches = true
    change()
    await flushPromises()
    expect(texts(w)).toEqual(['m1', 'm2'])
    vi.unstubAllGlobals()
  })

  it('counts a repeated message, says the count and starts its time again', async () => {
    const w = mountHost()
    message.success('Saved', 2)
    vi.advanceTimersByTime(1500)
    message.success('Saved', 2)
    await flushPromises()
    expect(texts(w)).toEqual(['Saved'])
    expect(w.get('[data-part="count"] [aria-hidden="true"]').text()).toBe('×2')
    expect(w.get('[data-part="count"] .sr-only').text()).toBe('2 times')
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(w.get('[role="status"]').text()).toBe('Saved, 2 times')
    vi.advanceTimersByTime(1700)
    await flushPromises()
    expect(texts(w)).toEqual(['Saved'])
    vi.advanceTimersByTime(100)
    await flushPromises()
    expect(toasts(w)).toHaveLength(0)
  })

  it('does not count across types, on VNodes, loading, actions or merge: false', async () => {
    const w = mountHost()
    message.success('Same', 0)
    message.info('Same', 0)
    message.success({ content: 'Same', duration: 0, merge: false })
    await flushPromises()
    expect(toasts(w)).toHaveLength(3)
    message.destroy()
    message.success(h('span', 'Node'), 0)
    message.success(h('span', 'Node'), 0)
    message.loading('Uploading', 0)
    await flushPromises()
    expect(toasts(w)).toHaveLength(3)
    message.destroy()
    message.loading('Uploading', 0)
    message.loading('Uploading', 0)
    message.success({ content: 'Deleted', duration: 0, action: { label: 'Undo' } })
    await flushPromises()
    expect(toasts(w)).toHaveLength(3)
    expect(w.find('[data-part="count"]').exists()).toBe(false)
  })

  it('useToast returns the same API on the same queue, kept on globalThis for hot reload', async () => {
    const w = mountHost()
    const toast = useToast()
    expect(Object.keys(toast).sort()).toEqual(['destroy', 'error', 'info', 'loading', 'success', 'warning'])
    toast.info('From useToast', 0)
    message.info('From message', 0)
    await flushPromises()
    expect(texts(w)).toEqual(['From useToast', 'From message'])
    expect((globalThis as Record<symbol, unknown>)[Symbol.for('ispa-element.toast-queue')]).toBeDefined()
  })

  it('takes the dismiss label from t and stops listening on unmount', async () => {
    const w = mountHost({ global: { plugins: [[IspaElement, { t: (key: string, fallback: string) => (key === 'ispa.toast.dismiss' ? 'Đóng' : fallback) }]] } })
    message.info('Xin chào', 0)
    await flushPromises()
    expect(w.get('[data-part="dismiss"]').attributes('aria-label')).toBe('Đóng')
    w.unmount()
    // With no host, timers wait again: a second host still gets the next message.
    message.info('Later', 1)
    vi.advanceTimersByTime(60_000)
    const again = mountHost()
    await flushPromises()
    expect(texts(again)).toEqual(['Xin chào', 'Later'])
  })

  describe('focus when a message is dismissed', () => {
    const outside = () => {
      const button = document.createElement('button')
      button.textContent = 'Save'
      document.body.append(button)
      return button
    }
    const dismissButtons = (w: ReturnType<typeof mountHost>) => w.findAll('[data-part="dismiss"]').map((b) => b.element as HTMLElement)
    // jsdom moves the focus but leaves relatedTarget empty on the events it fires, so the entry is dispatched
    // the way a browser reports it (the gate proves the real thing).
    // The clock moves 1ms first: Vue ignores an event that is not newer than the listener it reaches, and under
    // fake timers the clock has not moved since the host was mounted.
    const enterStack = (target: HTMLElement, from: HTMLElement) => {
      vi.advanceTimersByTime(1)
      target.focus()
      target.dispatchEvent(new FocusEvent('focusin', { bubbles: true, relatedTarget: from }))
    }

    it('moves to the next message, and to the previous one when the last is dismissed', async () => {
      const w = mountHost()
      message.info('One', 0)
      message.info('Two', 0)
      message.info('Three', 0)
      await flushPromises()
      dismissButtons(w)[1]!.focus()
      await toasts(w)[1]!.trigger('keydown', { key: 'Escape' })
      await flushPromises()
      // "Three" took the place of "Two".
      expect(texts(w)).toEqual(['One', 'Three'])
      expect(document.activeElement).toBe(dismissButtons(w)[1])
      // Dismissing the last one goes back to the one before it.
      await w.findAll('[data-part="dismiss"]')[1]!.trigger('click')
      await flushPromises()
      expect(texts(w)).toEqual(['One'])
      expect(document.activeElement).toBe(dismissButtons(w)[0])
    })

    it('returns to the element that had the focus before the stack when none is left', async () => {
      const save = outside()
      const w = mountHost()
      message.error('Could not save', 0)
      await flushPromises()
      save.focus()
      enterStack(dismissButtons(w)[0]!, save)
      await toasts(w)[0]!.trigger('keydown', { key: 'Escape' })
      await flushPromises()
      expect(toasts(w)).toHaveLength(0)
      expect(document.activeElement).toBe(save)
    })

    it('falls back to the document when that element is gone', async () => {
      const save = outside()
      const w = mountHost()
      message.error('Could not save', 0)
      await flushPromises()
      save.focus()
      enterStack(dismissButtons(w)[0]!, save)
      save.remove()
      await w.get('[data-part="dismiss"]').trigger('click')
      await flushPromises()
      expect(document.activeElement).toBe(document.body)
    })

    it('leaves the focus alone when the dismissed message did not hold it', async () => {
      const save = outside()
      const w = mountHost()
      const close = message.info('Background', 0)
      message.info('Other', 0)
      await flushPromises()
      save.focus()
      close()
      await flushPromises()
      expect(texts(w)).toEqual(['Other'])
      expect(document.activeElement).toBe(save)
    })
  })

  it('passes attributes to the host', () => {
    const w = mountHost({ attrs: { class: 'print:hidden', 'data-testid': 'toasts' } })
    expect(w.get('.i-toast').classes()).toEqual(expect.arrayContaining(['i-toast', 'print:hidden']))
    expect(w.get('.i-toast').attributes('data-testid')).toBe('toasts')
  })

  describe('action', () => {
    it('shows a text button before the dismiss button, and runs onClick then dismisses', async () => {
      const w = mountHost()
      const onClick = vi.fn()
      const onClose = vi.fn()
      message.success({ content: 'Post deleted', duration: 0, onClose, action: { label: 'Undo', onClick } })
      await flushPromises()
      const buttons = toasts(w)[0]!.findAll('button')
      expect(buttons.map((b) => b.attributes('data-part'))).toEqual(['action', 'dismiss'])
      expect(buttons[0]!.text()).toBe('Undo')
      expect(buttons[0]!.attributes('type')).toBe('button')
      await buttons[0]!.trigger('click')
      await flushPromises()
      expect(onClick).toHaveBeenCalledOnce()
      expect(toasts(w)).toHaveLength(0)
      expect(onClose).toHaveBeenCalledOnce()
    })

    it('dispatches the named event on window', async () => {
      const w = mountHost()
      const seen = vi.fn()
      window.addEventListener('post-undo', seen)
      message.info({ content: 'Post deleted', duration: 0, action: { label: 'Undo', event: 'post-undo' } })
      await flushPromises()
      await w.get('[data-part="action"]').trigger('click')
      window.removeEventListener('post-undo', seen)
      expect(seen).toHaveBeenCalledOnce()
      expect(toasts(w)).toHaveLength(0)
    })

    it('has no action button without an action', async () => {
      const w = mountHost()
      message.info('Plain', 0)
      await flushPromises()
      expect(w.find('[data-part="action"]').exists()).toBe(false)
    })

    it('stays at least ten seconds and is not removed while the focus is inside it', async () => {
      const w = mountHost()
      message.info({ content: 'Xóa bài viết', duration: 3, action: { label: 'Hoàn tác', onClick: () => {} } })
      await flushPromises()
      vi.advanceTimersByTime(9999)
      await flushPromises()
      expect(texts(w)).toEqual(['Xóa bài viết'])
      expect(w.get('[data-part="action"]').text()).toBe('Hoàn tác')
      await toasts(w)[0]!.trigger('focusin')
      vi.advanceTimersByTime(600_000)
      await flushPromises()
      expect(toasts(w)).toHaveLength(1)
      await toasts(w)[0]!.trigger('focusout')
      vi.advanceTimersByTime(1)
      await flushPromises()
      expect(toasts(w)).toHaveLength(0)
    })

    it('a sticky message with an action stays sticky', async () => {
      const w = mountHost()
      message.info({ content: 'Keep', duration: 0, action: { label: 'Undo', onClick: () => {} } })
      await flushPromises()
      vi.advanceTimersByTime(600_000)
      await flushPromises()
      expect(toasts(w)).toHaveLength(1)
    })
  })

  it('toast matches its contract', () => {
    expectContract(IToast, 'toast')
  })

  it('moves into the modal dialog on top, where it can be used, and back', async () => {
    const w = mountHost()
    const el = document.querySelector<HTMLElement>('.i-toast')!
    const home = el.parentNode
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    dialog.setAttribute('open', '')
    await vi.waitFor(() => expect(el.parentNode).toBe(dialog))
    message.error('Could not save', 0)
    await flushPromises()
    expect(dialog.querySelectorAll('[data-part="toast"]')).toHaveLength(1)
    // Escape on it is for the message, not for the dialog.
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    dialog.querySelector('[data-part="toast"]')!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    // The dialog leaves the page with the host in it: the host comes back all the same.
    dialog.removeAttribute('open')
    dialog.remove()
    await vi.waitFor(() => expect(el.parentNode).toBe(home))
    expect(w.exists()).toBe(true)
  })

  it('announces every message of one tick, and keeps a replaced message that holds the focus', async () => {
    const w = mountHost()
    message.success('First saved')
    message.info('Second thing')
    const region = () => w.get('[aria-live="polite"]').text()
    await flushPromises()
    expect(region()).toBe('First saved')
    vi.advanceTimersByTime(150)
    await flushPromises()
    expect(region()).toBe('Second thing')
    message.destroy()
    message.info({ content: 'Deleted', key: 'k', action: { label: 'Undo' } })
    await flushPromises()
    w.get<HTMLElement>('[data-part="action"]').element.focus()
    message.success({ content: 'Restored', key: 'k', duration: 1 })
    await flushPromises()
    expect(document.activeElement).toBe(w.get('[data-part="dismiss"]').element)
    vi.advanceTimersByTime(5000)
    await flushPromises()
    expect(texts(w)).toEqual(['Restored'])
  })
})
