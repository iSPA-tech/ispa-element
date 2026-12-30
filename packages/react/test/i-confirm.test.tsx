import '../../html/test/setup.ts'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { confirm, IConfirm, IModal, IspaProvider, type ConfirmConfig, type ConfirmHandle } from '../src'

const errors = vi.spyOn(console, 'error')
let handles: ConfirmHandle[] = []
beforeEach(() => {
  errors.mockClear()
  handles = []
})
afterEach(() => {
  act(() => handles.forEach((one) => one.destroy()))
  cleanup()
  expect(errors).not.toHaveBeenCalled()
})

const ask = (config: ConfirmConfig) => {
  let handle!: ConfirmHandle
  act(() => void handles.push((handle = confirm(config))))
  return handle
}
const page = () => {
  const view = render(<StrictMode><button type="button">Page</button><IConfirm /></StrictMode>)
  screen.getByRole('button', { name: 'Page' }).focus()
  return view
}
const dialog = () => screen.queryByRole('alertdialog')
const part = (name: string) => document.querySelector<HTMLButtonElement>(`.i-confirm [data-part="${name}"]`)!
const escape = () => fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
const wait = () => {
  let settle!: { fulfil: () => void; reject: () => void }
  const promise = new Promise<void>((resolve, reject) => (settle = { fulfil: resolve, reject: () => reject(new Error('no')) }))
  return { promise, fulfil: () => act(async () => settle.fulfil()), reject: () => act(async () => settle.reject()) }
}
const settled = () => act(async () => void (await new Promise((done) => setTimeout(done, 5))))

describe('confirm', () => {
  it('asks with a name and a text, starts on OK, locks the page, and gives the focus back on Escape', () => {
    page()
    expect(document.querySelector('.i-confirm')).toBeNull()
    const onOk = vi.fn()
    const onCancel = vi.fn()
    ask({ title: 'Leave?', content: 'Nothing is saved.', onOk, onCancel })
    expect(screen.getByRole('alertdialog', { name: 'Leave?', description: 'Nothing is saved.' })).toBeTruthy()
    expect(document.activeElement).toBe(part('ok'))
    expect(document.body.style.overflow).toBe('hidden')
    escape()
    expect(dialog()).toBeNull()
    expect([onOk.mock.calls.length, onCancel.mock.calls.length]).toEqual([0, 1])
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Page' }))
  })

  it('is on the page before the next task, so a second press on the opener cannot ask twice', async () => {
    page()
    const flag = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    flag.IS_REACT_ACT_ENVIRONMENT = false
    try {
      handles.push(confirm({ title: 'Delete?' }))
      for (let i = 0; i < 20; i++) await Promise.resolve()
      expect(document.querySelector('dialog')?.open).toBe(true)
    } finally {
      flag.IS_REACT_ACT_ENVIRONMENT = true
    }
  })

  it('keeps the typed text and the focus in the dialog while it is busy', async () => {
    page()
    const work = wait()
    ask({ title: 'Delete?', okType: 'danger', confirmText: 'Dune', onOk: () => work.promise })
    fireEvent.change(part('field'), { target: { value: 'Dune' } })
    act(() => part('ok').click())
    expect((part('field') as unknown as HTMLInputElement).readOnly).toBe(true)
    await work.reject()
    expect(document.activeElement).toBe(part('cancel'))
    const busy = wait()
    ask({ title: 'Remove?', okType: 'danger', onOk: () => busy.promise })
    act(() => part('ok').click())
    const over = ask({ title: 'Over' })
    act(() => over.destroy())
    expect(document.activeElement).toBe(part('ok'))
    await busy.fulfil()
  })

  it('opens again after it was closed, with OK and with Cancel', () => {
    page()
    const said: string[] = []
    const again = () => ask({ title: 'Go?', onOk: () => void said.push('ok'), onCancel: () => void said.push('cancel') })
    again()
    fireEvent.click(part('ok'))
    expect(dialog()).toBeNull()
    again()
    expect(document.activeElement).toBe(part('ok'))
    fireEvent.click(part('cancel'))
    expect(dialog()).toBeNull()
    expect(said).toEqual(['ok', 'cancel'])
  })

  it('starts on Cancel when the action destroys something, and draws OK red', () => {
    page()
    ask({ title: 'Delete?', okType: 'danger', okText: 'Delete', cancelText: 'Keep' })
    expect(document.activeElement).toBe(part('cancel'))
    expect([part('ok').textContent, part('cancel').textContent, part('ok').className.includes('--primary-danger')]).toEqual(['Delete', 'Keep', true])
  })

  it('is busy while the promise runs: one call, no way out, and then it closes', async () => {
    page()
    const work = wait()
    const onOk = vi.fn(() => work.promise)
    const onCancel = vi.fn()
    ask({ title: 'Delete?', onOk, onCancel })
    act(() => (part('ok').click(), part('ok').click()))
    fireEvent.click(part('ok'))
    expect(onOk).toHaveBeenCalledTimes(1)
    expect([part('ok').getAttribute('aria-busy'), part('cancel').disabled]).toEqual(['true', true])
    escape()
    escape()
    fireEvent.click(part('cancel'))
    // The browser closes it all the same: it is shown again.
    act(() => document.querySelector('dialog')!.close())
    await settled()
    expect([dialog() !== null, onCancel.mock.calls.length]).toEqual([true, 0])
    await work.fulfil()
    expect([dialog(), onCancel.mock.calls.length]).toEqual([null, 0])
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Page' }))
  })

  it.each([
    ['a rejection', () => Promise.reject(new Error('offline'))],
    ['an error', () => { throw new Error('offline') }],
  ])('stays open after %s, can be tried again, and cancelled', async (_, fail) => {
    page()
    const onOk = vi.fn<() => unknown>(fail)
    const onCancel = vi.fn()
    ask({ title: 'Publish?', okType: 'danger', onOk, onCancel })
    await act(async () => part('ok').click())
    expect(dialog()).not.toBeNull()
    expect([part('ok').getAttribute('aria-busy'), part('cancel').disabled]).toEqual([null, false])
    expect(document.activeElement).toBe(part('cancel'))
    await act(async () => part('ok').click())
    expect(onOk).toHaveBeenCalledTimes(2)
    escape()
    expect([dialog(), onCancel.mock.calls.length]).toEqual([null, 1])
  })

  it('shows the second question on top, each with a state of its own', async () => {
    page()
    const work = wait()
    ask({ title: 'First', onOk: () => work.promise })
    fireEvent.click(part('ok'))
    ask({ title: 'Second', confirmText: 'x' })
    expect(screen.getByRole('alertdialog', { name: 'Second' })).toBeTruthy()
    expect([part('ok').getAttribute('aria-busy'), document.activeElement]).toEqual([null, part('field')])
    escape()
    expect(screen.getByRole('alertdialog', { name: 'First' })).toBeTruthy()
    expect([part('ok').getAttribute('aria-busy'), document.activeElement]).toEqual(['true', part('ok')])
    ask({ title: 'Third' })
    await work.fulfil()
    expect(screen.getByRole('alertdialog', { name: 'Third' })).toBeTruthy()
    escape()
    expect(dialog()).toBeNull()
  })

  it('asks for a text first', () => {
    page()
    const onOk = vi.fn()
    const question: ConfirmConfig = { title: 'Delete the site?', okType: 'danger', confirmText: ' my-site ', onOk }
    ask(question)
    const field = () => screen.getByLabelText<HTMLInputElement>('Type my-site to confirm')
    expect(document.activeElement).toBe(field())
    for (const text of ['', 'my-sit', 'My-Site']) {
      fireEvent.change(field(), { target: { value: text } })
      fireEvent.keyDown(field(), { key: 'Enter' })
      expect(part('ok').disabled).toBe(true)
    }
    expect(onOk).not.toHaveBeenCalled()
    fireEvent.change(field(), { target: { value: ' my-site ' } })
    fireEvent.keyDown(field(), { key: 'Enter', isComposing: true })
    expect(onOk).not.toHaveBeenCalled()
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect([onOk.mock.calls.length, dialog()]).toEqual([1, null])
    ask(question)
    expect(field().value).toBe('')
  })

  it('has one button for a message, and the icon of its type', () => {
    page()
    ask({ type: 'success', title: 'Sent', okCancel: false, okType: 'danger' })
    expect(part('cancel')).toBeNull()
    expect(part('icon').getAttribute('class')).toContain('--success')
    expect(document.activeElement).toBe(part('ok'))
  })

  it('changes while it is open, and closes without an answer', async () => {
    page()
    const onOk = vi.fn()
    const onCancel = vi.fn()
    const handle = ask({ title: 'One', okButtonProps: { disabled: true }, onOk, onCancel })
    fireEvent.click(part('ok'))
    expect(onOk).not.toHaveBeenCalled()
    act(() => handle.update({ title: <em>Two</em>, okButtonProps: undefined }))
    expect(screen.getByRole('alertdialog', { name: 'Two' })).toBeTruthy()
    const work = wait()
    act(() => handle.update({ onOk: () => work.promise }))
    fireEvent.click(part('ok'))
    act(() => handle.destroy())
    expect(dialog()).toBeNull()
    ask({ title: 'Next' })
    // The old answer comes late, and is not for the question that is open now.
    await work.reject()
    act(() => handle.update({ title: 'Late' }))
    expect(screen.getByRole('alertdialog', { name: 'Next' })).toBeTruthy()
    expect(onCancel).not.toHaveBeenCalled()
  })
})

describe('IConfirm', () => {
  it('opens what was asked before it, also from an effect under StrictMode', () => {
    function Page() {
      useEffect(() => confirm({ title: 'Early' }).destroy, [])
      return null
    }
    render(<StrictMode><Page /><IConfirm /></StrictMode>)
    expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
    expect(document.activeElement).toBe(part('ok'))
  })

  it('lets the page go when it is taken away while the promise runs', async () => {
    const work = wait()
    const { unmount, container } = page()
    ask({ title: 'Delete?', onOk: () => work.promise })
    fireEvent.click(part('ok'))
    unmount()
    expect(document.body.style.overflow).toBe('')
    expect([...document.body.children]).toEqual([container])
    await work.fulfil()
    page()
    expect(dialog()).toBeNull()
  })

  it('gives the focus back to the dialog it was asked from', () => {
    render(<><IModal open title="Edit"><input aria-label="Name" /></IModal><IConfirm /></>)
    act(() => screen.getByLabelText('Name').focus())
    ask({ title: 'Discard?' })
    expect(document.activeElement).toBe(part('ok'))
    escape()
    expect(document.activeElement).toBe(screen.getByLabelText('Name'))
    expect(screen.getByRole('dialog', { name: 'Edit' })).toBeTruthy()
  })

  it('has texts of the page, and attributes for the dialog', () => {
    render(<IspaProvider t={(key, fallback) => ({ 'ispa.confirm.ok': 'Đồng ý', 'ispa.confirm.type-to-confirm': 'Nhập {text}' })[key] ?? fallback}><IConfirm id="ask" className="own" /></IspaProvider>)
    ask({ title: 'Xóa?', confirmText: 'abc' })
    expect(screen.getByLabelText('Nhập abc').closest('#ask.own')).not.toBeNull()
    expect(part('ok').textContent).toBe('Đồng ý')
  })

  describe('afterClose', () => {
    const free = () => document.querySelector('dialog[open]') === null

    it.each(['ok', 'cancel', 'destroy'])('runs once the dialog has closed: %s', async (way) => {
      page()
      const calls: string[] = []
      const handle = ask({ title: 'Delete?', onOk: () => void calls.push('ok'), onCancel: () => void calls.push('cancel'), afterClose: () => void calls.push(`closed, free: ${free()}`) })
      act(() => (way === 'destroy' ? handle.destroy() : part(way).click()))
      await settled()
      expect(calls).toEqual([...(way === 'destroy' ? [] : [way]), 'closed, free: true'])
      act(() => handle.destroy())
      await settled()
      expect(calls.filter((call) => call.startsWith('closed'))).toHaveLength(1)
    })

    it('works with a store that an older copy of the package made', async () => {
      const state = (globalThis as Record<symbol, unknown>)[Symbol.for('ispa-element.react.confirm-store')] as { closed?: unknown }
      delete state.closed
      page()
      const afterClose = vi.fn()
      ask({ title: 'Delete?', afterClose })
      act(() => part('ok').click())
      await settled()
      expect([free(), afterClose.mock.calls.length]).toEqual([true, 1])
    })

    it('comes after the focus has gone back, so the page can move it', async () => {
      page()
      const target = document.body.appendChild(Object.assign(document.createElement('h2'), { tabIndex: -1 }))
      let before: Element | null = null
      ask({ title: 'Delete?', afterClose: () => ((before = document.activeElement), target.focus()) })
      act(() => part('ok').click())
      await settled()
      expect(before).toBe(screen.getByRole('button', { name: 'Page' }))
      expect(document.activeElement).toBe(target)
      target.remove()
    })

    it('does not run while a refused OK keeps the dialog, and waits for the last of several', async () => {
      page()
      const calls: string[] = []
      const answer = wait()
      ask({ title: 'First', afterClose: () => void calls.push(`first ${free()}`) })
      ask({ title: 'Second', onOk: () => answer.promise, afterClose: () => void calls.push(`second ${free()}`) })
      act(() => part('ok').click())
      await answer.reject()
      await settled()
      expect(calls).toEqual([])
      act(() => part('cancel').click())
      await settled()
      expect(calls).toEqual([])
      act(() => part('ok').click())
      await settled()
      expect(calls).toEqual(['second true', 'first true'])
    })

    it('runs without a host, takes a changed option, can ask again, and an error stops no other', async () => {
      const report = vi.fn()
      vi.stubGlobal('reportError', report)
      const error = new Error('page')
      const last = vi.fn()
      const first = ask({ title: 'A', afterClose: () => { throw error } })
      const second = ask({ title: 'B' })
      second.update({ afterClose: last })
      first.destroy()
      second.destroy()
      await settled()
      vi.unstubAllGlobals()
      expect(report).toHaveBeenCalledWith(error)
      expect(last).toHaveBeenCalledOnce()
      page()
      ask({ title: 'Saved?', afterClose: () => void ask({ title: 'Print?' }) })
      act(() => part('ok').click())
      await settled()
      expect(screen.getByRole('alertdialog', { name: 'Print?' })).toBeTruthy()
    })
  })
})
