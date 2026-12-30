import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { confirm, IConfirm, IspaElement, Modal } from '../src/index.ts'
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

const hosts: Array<{ unmount(): void }> = []
const handles: Array<{ destroy(): void }> = []
const mountHost = (options: Record<string, unknown> = {}) => {
  const w = mount(IConfirm, { attachTo: document.body, global: { plugins: [[IspaElement, options]] } })
  hosts.push(w)
  return w
}
const ask = (config: Parameters<typeof confirm>[0]) => {
  const handle = confirm(config)
  handles.push(handle)
  return handle
}
type Host = ReturnType<typeof mountHost>
const dialog = (w: Host) => w.get<HTMLDialogElement>('dialog')
const isOpen = (w: Host) => dialog(w).element.hasAttribute('open')

afterEach(() => {
  for (const handle of handles.splice(0)) handle.destroy()
  for (const host of hosts.splice(0)) host.unmount()
  document.body.innerHTML = ''
})

describe('confirm and IConfirm', () => {
  it('queues before host mounts', async () => {
    ask({ title: 'Leave without saving?', content: 'Your changes will be lost.' })
    const w = mountHost()
    await flushPromises()
    expect(isOpen(w)).toBe(true)
    expect(w.get('[data-part="title"]').text()).toBe('Leave without saving?')
    expect(w.get('[data-part="content"]').text()).toBe('Your changes will be lost.')
    // Named for assistive technology by its title and described by its content.
    expect(dialog(w).attributes('role')).toBe('alertdialog')
    expect(document.getElementById(dialog(w).attributes('aria-labelledby')!)!.textContent).toBe('Leave without saving?')
    expect(document.getElementById(dialog(w).attributes('aria-describedby')!)!.textContent).toBe('Your changes will be lost.')
  })

  it('confirm resolves on OK', async () => {
    const w = mountHost()
    let finish: () => void = () => {}
    const onOk = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
    ask({ title: 'Delete this post?', okText: 'Delete', cancelText: 'Keep', okType: 'danger', onOk })
    await flushPromises()
    const ok = w.get('[data-part="ok"]')
    expect(ok.text()).toBe('Delete')
    expect(w.get('[data-part="cancel"]').text()).toBe('Keep')
    // A destructive action starts on Cancel, so a second Enter does not delete.
    expect(document.activeElement).toBe(w.get('[data-part="cancel"]').element)
    expect(document.body.style.overflow).toBe('hidden')

    await ok.trigger('click')
    expect(onOk).toHaveBeenCalledOnce()
    // The promise is pending: OK is busy, the dialog stays, and Cancel does nothing.
    expect(ok.attributes('aria-busy')).toBe('true')
    await w.get('[data-part="cancel"]').trigger('click')
    expect(isOpen(w)).toBe(true)

    finish()
    await flushPromises()
    expect(isOpen(w)).toBe(false)
  })

  it('closes at once when onOk is not a promise, and without onOk', async () => {
    const w = mountHost()
    const onOk = vi.fn()
    ask({ title: 'Publish?', onOk })
    await flushPromises()
    await w.get('[data-part="ok"]').trigger('click')
    await flushPromises()
    expect(onOk).toHaveBeenCalledOnce()
    expect(isOpen(w)).toBe(false)

    Modal.confirm({ title: 'Just OK' })
    await flushPromises()
    expect(w.get('[data-part="ok"]').text()).toBe('OK')
    expect(w.get('[data-part="cancel"]').text()).toBe('Cancel')
    await w.get('[data-part="ok"]').trigger('click')
    await flushPromises()
    expect(isOpen(w)).toBe(false)
  })

  it('rejected onOk keeps dialog open', async () => {
    const w = mountHost()
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    ask({ title: 'Delete?', onOk: () => Promise.reject(new Error('Server said no')) })
    await flushPromises()
    await w.get('[data-part="ok"]').trigger('click')
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve))
    process.off('unhandledRejection', unhandled)

    expect(isOpen(w)).toBe(true)
    // The spinner stopped and OK can be pressed again; nothing was thrown.
    expect(w.get('[data-part="ok"]').attributes('aria-busy')).toBeUndefined()
    expect(w.get('[data-part="ok"]').attributes('disabled')).toBeUndefined()
    expect(unhandled).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(w.get('[data-part="ok"]').element)

    // A function that throws is treated the same way.
    handles.splice(0).forEach((handle) => handle.destroy())
    await flushPromises()
    ask({
      title: 'Throws',
      onOk: () => {
        throw new Error('Broken')
      },
    })
    await flushPromises()
    await w.get('[data-part="ok"]').trigger('click')
    await flushPromises()
    expect(isOpen(w)).toBe(true)
  })

  it('after a rejected onOk the person can retry, and Escape or Cancel work again', async () => {
    const w = mountHost()
    let fail: (error: Error) => void = () => {}
    const onOk = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)))
    const onCancel = vi.fn()
    for (const [index, close] of [
      () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })),
      () => (w.get('[data-part="cancel"]').element as HTMLElement).click(),
    ].entries()) {
      ask({ title: 'Delete?', okType: 'danger', onOk, onCancel })
      await flushPromises()
      for (let tries = 0; tries < 2; tries++) {
        await w.get('[data-part="ok"]').trigger('click')
        fail(new Error('Server said no'))
        await flushPromises()
        expect(w.get('[data-part="ok"]').attributes('aria-busy')).toBeUndefined()
        expect(w.get('[data-part="cancel"]').attributes('disabled')).toBeUndefined()
        expect(dialog(w).element.contains(document.activeElement)).toBe(true)
      }
      close()
      await flushPromises()
      expect(onCancel).toHaveBeenCalledTimes(index + 1)
      expect(isOpen(w)).toBe(false)
    }
    expect(onOk).toHaveBeenCalledTimes(4)
  })

  it('Esc cancels and restores focus', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const w = mountHost()
    const onCancel = vi.fn()
    const onOk = vi.fn()
    ask({ title: 'Discard draft?', onCancel, onOk })
    await flushPromises()
    expect(document.activeElement).toBe(w.get('[data-part="ok"]').element)

    // The browser fires `cancel` on the dialog for Escape.
    const event = new Event('cancel', { cancelable: true })
    dialog(w).element.dispatchEvent(event)
    await flushPromises()
    expect(event.defaultPrevented).toBe(true)
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onOk).not.toHaveBeenCalled()
    expect(isOpen(w)).toBe(false)
    expect(document.activeElement).toBe(opener)
  })

  it('stacks a second dialog on the first, and destroy and update work from the handle', async () => {
    const w = mountHost()
    const first = ask({ title: 'First' })
    const second = ask({ title: 'Second', content: h('em', 'With markup') })
    await flushPromises()
    expect(w.get('[data-part="title"]').text()).toBe('Second')
    expect(w.get('[data-part="content"] em').text()).toBe('With markup')

    second.update({ title: 'Second, renamed', okButtonProps: { disabled: true } })
    await flushPromises()
    expect(w.get('[data-part="title"]').text()).toBe('Second, renamed')
    expect(w.get('[data-part="ok"]').attributes('disabled')).toBeDefined()

    second.destroy()
    await flushPromises()
    expect(isOpen(w)).toBe(true)
    expect(w.get('[data-part="title"]').text()).toBe('First')
    first.destroy()
    await flushPromises()
    expect(isOpen(w)).toBe(false)
  })

  it('takes the button labels from t', async () => {
    const w = mountHost({ t: (key: string, fallback: string) => ({ 'ispa.confirm.ok': 'Đồng ý', 'ispa.confirm.cancel': 'Huỷ' })[key] ?? fallback })
    ask({ title: 'Xoá?' })
    await flushPromises()
    expect(w.get('[data-part="ok"]').text()).toBe('Đồng ý')
    expect(w.get('[data-part="cancel"]').text()).toBe('Huỷ')
  })

  it('Modal.warning and its siblings raise a one-button dialog', async () => {
    const w = mountHost()
    const onOk = vi.fn()
    const onCancel = vi.fn()
    handles.push(Modal.warning({ title: 'A rule refused this', content: h('p', { 'data-test': 'why' }, 'Nothing changed.'), okText: 'Understood', onOk }))
    await flushPromises()
    expect(isOpen(w)).toBe(true)
    expect(w.find('[data-part="cancel"]').exists()).toBe(false)
    expect(w.get('[data-test="why"]').text()).toBe('Nothing changed.')
    const ok = w.get('[data-part="ok"]')
    expect(ok.text()).toBe('Understood')
    expect(document.activeElement).toBe(ok.element)
    await ok.trigger('click')
    await flushPromises()
    expect(onOk).toHaveBeenCalledOnce()
    expect(isOpen(w)).toBe(false)

    // Each kind has its own icon colour; Escape still closes and calls onCancel.
    for (const [kind, tone] of [['info', 'text-info-mark'], ['success', 'text-success-mark'], ['error', 'text-danger-mark'], ['warning', 'text-warning-mark']] as const) {
      const handle = Modal[kind]({ title: kind, onCancel })
      handles.push(handle)
      await flushPromises()
      expect(w.get('[data-part="icon"]').classes(), kind).toContain(tone)
      expect(w.find('[data-part="cancel"]').exists(), kind).toBe(false)
      handle.destroy()
      await flushPromises()
    }
    handles.push(Modal.error({ title: 'Failed', onCancel }))
    await flushPromises()
    await dialog(w).trigger('cancel')
    await flushPromises()
    expect(onCancel).toHaveBeenCalledOnce()
    expect(isOpen(w)).toBe(false)
  })

  it('confirm matches its contract', () => {
    expectContract(IConfirm, 'confirm')
  })

  const escape = (w: Host) => {
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    dialog(w).element.dispatchEvent(event)
    return event
  }

  it('stays on screen while onOk is pending, whatever the browser does with Escape', async () => {
    const w = mountHost()
    const onCancel = vi.fn()
    ask({ title: 'Delete?', onOk: () => new Promise(() => {}), onCancel })
    await flushPromises()
    await w.get('[data-part="ok"]').trigger('click')
    expect(escape(w).defaultPrevented).toBe(true)
    dialog(w).element.close()
    await flushPromises()
    expect(isOpen(w)).toBe(true)
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('a dialog that waits stays busy when another one with its own promise comes and goes', async () => {
    const w = mountHost()
    const first = vi.fn(() => new Promise<void>(() => {}))
    ask({ title: 'First', onOk: first })
    await flushPromises()
    await w.get('[data-part="ok"]').trigger('click')
    ask({ title: 'Second', onOk: () => Promise.resolve() })
    await flushPromises()
    await w.get('[data-part="ok"]').trigger('click')
    await flushPromises()
    expect(w.get('[data-part="title"]').text()).toBe('First')
    await w.get('[data-part="ok"]').trigger('click')
    expect(first).toHaveBeenCalledOnce()
  })

  describe('afterClose', () => {
    /** Whether the page can take the focus: no dialog is open. */
    const free = () => document.querySelector('dialog[open]') === null

    it.each(['ok', 'cancel', 'destroy'])('runs once the dialog has closed: %s', async (way) => {
      const w = mountHost()
      const calls: string[] = []
      const handle = ask({
        title: 'Delete?',
        onOk: () => void calls.push('ok'),
        onCancel: () => void calls.push('cancel'),
        afterClose: () => void calls.push(`closed, free: ${free()}`),
      })
      await flushPromises()
      if (way === 'destroy') handle.destroy()
      else await w.get(`[data-part="${way}"]`).trigger('click')
      await flushPromises()
      expect(calls).toEqual([...(way === 'destroy' ? [] : [way]), 'closed, free: true'])
      handle.destroy()
      await flushPromises()
      expect(calls.filter((call) => call.startsWith('closed'))).toHaveLength(1)
    })

    it('moves the focus where the page wants it when the opener is gone', async () => {
      const w = mountHost()
      document.body.insertAdjacentHTML('beforeend', '<button id="row">Delete</button><h2 id="list" tabindex="-1">Books</h2>')
      const list = document.getElementById('list')!
      document.getElementById('row')!.focus()
      ask({ title: 'Delete?', onOk: () => document.getElementById('row')!.remove(), afterClose: () => list.focus() })
      await flushPromises()
      await w.get('[data-part="ok"]').trigger('click')
      await flushPromises()
      expect(document.activeElement).toBe(list)
    })

    it('waits for an `onOk` that is pending, and does not run while a refused one keeps the dialog', async () => {
      const w = mountHost()
      const afterClose = vi.fn()
      let refuse: (reason: Error) => void = () => {}
      ask({ title: 'Publish?', onOk: () => new Promise((_, reject) => (refuse = reject)), afterClose })
      await flushPromises()
      await w.get('[data-part="ok"]').trigger('click')
      refuse(new Error('offline'))
      await flushPromises()
      expect(isOpen(w)).toBe(true)
      expect(afterClose).not.toHaveBeenCalled()
      await w.get('[data-part="cancel"]').trigger('click')
      await flushPromises()
      expect(afterClose).toHaveBeenCalledOnce()
    })

    it('waits for the last of several dialogs, and keeps their order', async () => {
      const w = mountHost()
      const calls: string[] = []
      ask({ title: 'First', afterClose: () => void calls.push(`first ${free()}`) })
      ask({ title: 'Second', afterClose: () => void calls.push(`second ${free()}`) })
      await flushPromises()
      await w.get('[data-part="ok"]').trigger('click')
      await flushPromises()
      expect(isOpen(w)).toBe(true)
      expect(calls).toEqual([])
      await w.get('[data-part="ok"]').trigger('click')
      await flushPromises()
      expect(calls).toEqual(['second true', 'first true'])
    })

    it('runs once for a dialog that ends while no host is mounted, and once with two hosts', async () => {
      const host = mountHost()
      const afterClose = vi.fn()
      const handle = ask({ title: 'Leave?', afterClose })
      await flushPromises()
      host.unmount()
      hosts.length = 0
      await flushPromises()
      expect(afterClose).not.toHaveBeenCalled()
      handle.destroy()
      await flushPromises()
      expect(afterClose).toHaveBeenCalledOnce()
      mountHost()
      mountHost()
      const second = vi.fn()
      ask({ title: 'Again?', afterClose: second }).destroy()
      await flushPromises()
      expect(second).toHaveBeenCalledOnce()
      expect(afterClose).toHaveBeenCalledOnce()
    })

    it('reports an error of one call and still runs the others', async () => {
      const report = vi.fn()
      vi.stubGlobal('reportError', report)
      mountHost()
      const error = new Error('page')
      const calls = vi.fn()
      const [first, second] = [ask({ title: 'A', afterClose: () => { throw error } }), ask({ title: 'B', afterClose: calls })]
      await flushPromises()
      first.destroy()
      second.destroy()
      await flushPromises()
      vi.unstubAllGlobals()
      expect(report).toHaveBeenCalledWith(error)
      expect(calls).toHaveBeenCalledOnce()
    })

    it('can ask the next question, takes a changed option, and works for `Modal.info`', async () => {
      const w = mountHost()
      const last = vi.fn()
      const handle = Modal.info({ title: 'Saved' })
      handles.push(handle)
      handle.update({ afterClose: () => void ask({ title: 'Print?', afterClose: last }) })
      await flushPromises()
      await w.get('[data-part="ok"]').trigger('click')
      await flushPromises()
      expect(w.get('[data-part="title"]').text()).toBe('Print?')
      expect(isOpen(w)).toBe(true)
      await w.get('[data-part="ok"]').trigger('click')
      await flushPromises()
      expect(last).toHaveBeenCalledOnce()
    })
  })
})
