import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { confirm, IConfirm, IspaElement } from '../src/index.ts'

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
const field = (w: Host) => w.find<HTMLInputElement>('[data-part="field"]')
const ok = (w: Host) => w.get<HTMLButtonElement>('[data-part="ok"]')

afterEach(() => {
  for (const handle of handles.splice(0)) handle.destroy()
  for (const host of hosts.splice(0)) host.unmount()
  document.body.innerHTML = ''
})

describe('confirm with confirmText', () => {
  it('has no field and OK is enabled without the option', async () => {
    const w = mountHost()
    ask({ title: 'Delete?', onOk: vi.fn() })
    await flushPromises()
    expect(field(w).exists()).toBe(false)
    expect(ok(w).element.disabled).toBe(false)
  })

  it('asks for the text in a labelled field that has the focus, with OK disabled', async () => {
    const w = mountHost()
    ask({ title: 'Delete site?', okType: 'danger', confirmText: 'my-site', onOk: vi.fn() })
    await flushPromises()
    const input = field(w)
    expect(input.exists()).toBe(true)
    expect(input.attributes('autocomplete')).toBe('off')
    expect(input.attributes('spellcheck')).toBe('false')
    const label = w.get(`label[for="${input.attributes('id')}"]`)
    expect(label.text()).toBe('Type my-site to confirm')
    expect(label.get('strong').text()).toBe('my-site')
    expect(document.activeElement).toBe(input.element)
    expect(ok(w).element.disabled).toBe(true)
  })

  it('enables OK only when the trimmed text matches exactly', async () => {
    const onOk = vi.fn()
    const w = mountHost()
    ask({ title: 'Delete site?', confirmText: ' my-site ', onOk })
    await flushPromises()
    const input = field(w)
    for (const wrong of ['my-sit', 'my-site2', 'My-Site', 'my site', '']) {
      await input.setValue(wrong)
      expect(ok(w).element.disabled, wrong).toBe(true)
    }
    await input.setValue('  my-site  ')
    expect(ok(w).element.disabled).toBe(false)
    await ok(w).trigger('click')
    await flushPromises()
    expect(onOk).toHaveBeenCalledTimes(1)
  })

  it('Enter in the field does nothing until the text matches, then confirms', async () => {
    const onOk = vi.fn()
    const w = mountHost()
    ask({ title: 'Delete site?', confirmText: 'my-site', onOk })
    await flushPromises()
    const input = field(w)
    await input.setValue('my-')
    await input.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(onOk).not.toHaveBeenCalled()
    expect(w.get('dialog').element.hasAttribute('open')).toBe(true)
    await input.setValue('my-site')
    await input.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(onOk).toHaveBeenCalledTimes(1)
    expect(w.get('dialog').element.hasAttribute('open')).toBe(false)
  })

  it('an empty confirmText asks for nothing', async () => {
    const w = mountHost()
    ask({ title: 'Delete?', confirmText: '  ', onOk: vi.fn() })
    await flushPromises()
    expect(field(w).exists()).toBe(false)
    expect(ok(w).element.disabled).toBe(false)
  })

  it('the next dialog starts with an empty field, and the label follows the language', async () => {
    const w = mountHost({ t: (key: string, fallback: string) => (key === 'ispa.confirm.type-to-confirm' ? 'Gõ {text} để xác nhận' : fallback) })
    const first = ask({ title: 'A', confirmText: 'one' })
    await flushPromises()
    expect(w.get('label').text()).toBe('Gõ one để xác nhận')
    await field(w).setValue('one')
    first.destroy()
    ask({ title: 'B', confirmText: 'one' })
    await flushPromises()
    expect(field(w).element.value).toBe('')
    expect(ok(w).element.disabled).toBe(true)
  })
})
