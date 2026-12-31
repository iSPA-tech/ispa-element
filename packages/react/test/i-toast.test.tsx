import '../../html/test/setup.ts'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useEffect, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IModal, IspaProvider, IToast, message, useToast } from '../src'

const errors = vi.spyOn(console, 'error')
beforeEach(() => {
  vi.useFakeTimers()
  errors.mockClear()
})
afterEach(() => {
  act(() => message.destroy())
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.documentElement.removeAttribute('style')
  expect(errors).not.toHaveBeenCalled()
})

const page = () => render(<StrictMode><button type="button">Page</button><IToast /></StrictMode>)
const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)))
const raise = <T,>(fn: () => T) => {
  let result!: T
  act(() => void (result = fn()))
  return result
}
const toasts = () => [...document.querySelectorAll<HTMLElement>('[data-part="toast"]')]
const texts = () => toasts().map((el) => el.querySelector('[data-part="content"]')!.textContent)
const dismiss = (at: number) => toasts()[at]!.querySelector<HTMLButtonElement>('[data-part="dismiss"]')!
const said = (live: string) => document.querySelector(`.i-toast [aria-live="${live}"]`)!.textContent

describe('message', () => {
  it('shows a message for 3 seconds, and an error until it is dismissed', async () => {
    page()
    raise(() => (message.success('Saved'), message.error('Could not save')))
    expect(texts()).toEqual(['Saved', 'Could not save'])
    await pass(2900)
    expect(toasts()).toHaveLength(2)
    await pass(200)
    expect(texts()).toEqual(['Could not save'])
    await pass(60_000)
    expect(texts()).toEqual(['Could not save'])
    fireEvent.click(dismiss(0))
    expect(toasts()).toHaveLength(0)
  })

  it.each(['pointer', 'focus'])('lets a message go that the %s held when its host left the page', async (by) => {
    const view = page()
    raise(() => message.success('Saved'))
    if (by === 'pointer') fireEvent.pointerEnter(toasts()[0]!)
    else act(() => dismiss(0).focus())
    view.unmount()
    page()
    expect(texts()).toEqual(['Saved'])
    await pass(10_000)
    expect(texts()).toEqual([])
  })

  it('announces a message that becomes an error with the same words', async () => {
    page()
    raise(() => message.loading({ content: 'Publish', key: 'a', duration: 0 }))
    await pass(500)
    raise(() => message.error({ content: 'Publish', key: 'a' }))
    await pass(500)
    expect(said('assertive')).toBe('Publish')
  })

  it('takes a duration, a callback in either place, and the object form', async () => {
    page()
    const closed = vi.fn()
    raise(() => {
      message.info('One', 1, () => closed('one'))
      message.info('Two', () => closed('two'))
      message.warning({ content: 'Three', duration: 5, onClose: () => closed('three') })
    })
    await pass(1100)
    expect(closed.mock.calls.flat()).toEqual(['one'])
    await pass(2000)
    expect(closed.mock.calls.flat()).toEqual(['one', 'two'])
    await pass(2000)
    expect(closed.mock.calls.flat()).toEqual(['one', 'two', 'three'])
  })

  it('closes with the function it returned, also while it waits, and replaces by key', () => {
    page()
    const closed = vi.fn()
    raise(() => message.loading({ content: 'Publishing', key: 'publish', duration: 0 }))
    raise(() => message.success({ content: 'Published', key: 'publish' }))
    expect(texts()).toEqual(['Published'])
    const [, , waiting] = raise(() => [message.info('A', 0), message.info('B', 0), message.info('C', 0, closed)])
    expect(texts()).toEqual(['Published', 'A', 'B'])
    raise(waiting!)
    expect(closed).toHaveBeenCalledTimes(1)
    raise(() => message.destroy('publish'))
    expect(texts()).toEqual(['A', 'B'])
  })

  it('counts the same text once more, and keeps apart what is told to', () => {
    page()
    raise(() => (message.info('New'), message.info('New')))
    expect(toasts()).toHaveLength(1)
    const count = toasts()[0]!.querySelector('[data-part="count"]')!
    expect([count.textContent, count.nextElementSibling!.textContent]).toEqual(['×2', '2 times'])
    raise(() => message.info({ content: 'New', merge: false }))
    expect(toasts()).toHaveLength(2)
  })

  it('draws React content, also a list and a number', () => {
    page()
    raise(() => (message.info(<a href="#x">Open</a>), message.info(['a', 'b']), message.info(3)))
    expect(screen.getByRole('link', { name: 'Open' })).toBeTruthy()
    expect(texts()).toEqual(['Open', 'ab', '3'])
  })

  it('runs an action once, however fast it is pressed, and keeps the message for it', async () => {
    page()
    const undo = vi.fn()
    raise(() => message.success({ content: 'Deleted', action: { label: 'Undo', onClick: undo } }))
    await pass(9000)
    const button = screen.getByRole('button', { name: 'Undo' })
    act(() => (button.click(), button.click()))
    expect(undo).toHaveBeenCalledTimes(1)
    expect(toasts()).toHaveLength(0)
  })

  it('gives the same object from the hook', () => {
    const seen: unknown[] = []
    function Page() {
      seen.push(useToast())
      return null
    }
    render(<Page />)
    expect(seen.every((one) => one === message)).toBe(true)
  })
})

describe('IToast', () => {
  it('shows what was raised before it, and starts the time then', async () => {
    message.info('Early')
    await pass(10_000)
    page()
    expect(texts()).toEqual(['Early'])
    expect(said('polite')).toBe('Early')
    await pass(3100)
    expect(toasts()).toHaveLength(0)
  })

  it('announces politely, an error at once, and several one after the other', async () => {
    page()
    raise(() => (message.success('Saved'), message.info(<b>Bold</b>), message.error('Failed')))
    expect([said('polite'), said('assertive')]).toEqual(['Saved', 'Failed'])
    await pass(150)
    expect(said('polite')).toBe('Bold')
    await pass(150)
    raise(() => message.success('Saved'))
    expect(said('polite')).toBe('Saved, 2 times')
    expect(toasts()[0]!.closest('[aria-live]')).toBeNull()
  })

  it('waits while the pointer is over a message or the focus is in it', async () => {
    page()
    raise(() => message.info('Stay'))
    fireEvent.pointerEnter(toasts()[0]!)
    await pass(5000)
    act(() => dismiss(0).focus())
    fireEvent.pointerLeave(toasts()[0]!)
    await pass(5000)
    expect(toasts()).toHaveLength(1)
    act(() => screen.getByRole('button', { name: 'Page' }).focus())
    await pass(3100)
    expect(toasts()).toHaveLength(0)
  })

  it('moves the focus to the next message, and after the last one back to where it was', () => {
    page()
    const opener = screen.getByRole('button', { name: 'Page' })
    opener.focus()
    raise(() => (message.info('A', 0), message.info('B', 0)))
    act(() => dismiss(0).focus())
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(texts()).toEqual(['B'])
    expect(document.activeElement).toBe(dismiss(0))
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(toasts()).toHaveLength(0)
    expect(document.activeElement).toBe(opener)
  })

  it('keeps the focus in a message that is replaced and loses the button that had it', () => {
    page()
    raise(() => message.info({ content: 'Deleted', key: 'k', duration: 0, action: { label: 'Undo' } }))
    act(() => screen.getByRole('button', { name: 'Undo' }).focus())
    raise(() => message.success({ content: 'Restored', key: 'k', duration: 0 }))
    expect(document.activeElement).toBe(dismiss(0))
  })

  it('lets a message fade out in its place, out of reach, and lets its key come back', async () => {
    document.documentElement.style.setProperty('--transition-duration-fast', '150ms')
    page()
    const host = document.querySelector<HTMLElement>('.i-toast')!
    host.style.setProperty('--transition-duration-fast', '150ms')
    raise(() => (message.info({ content: 'A', key: 'a', duration: 0 }), message.info('B', 0)))
    raise(() => message.destroy('a'))
    expect(texts()).toEqual(['A', 'B'])
    expect([toasts()[0]!.hasAttribute('inert'), toasts()[0]!.className.includes('--leaving'), toasts()[1]!.hasAttribute('inert')]).toEqual([true, true, false])
    raise(() => message.info({ content: 'A again', key: 'a', duration: 0 }))
    await pass(200)
    expect(texts()).toEqual(['B', 'A again'])
    expect(toasts()[1]!.hasAttribute('inert')).toBe(false)
    raise(() => message.destroy('a'))
    await pass(200)
    expect(texts()).toEqual(['B'])
  })

  it('dismisses a message that a finger pushes away', () => {
    page()
    raise(() => message.info('Push', 0))
    const push = (to: number) => {
      const touch = (type: string, clientX: number) => {
        const event = new MouseEvent(type, { bubbles: true, clientX })
        Object.defineProperty(event, 'pointerType', { value: 'touch' })
        fireEvent(toasts()[0]!, event)
      }
      touch('pointerdown', 0)
      touch('pointermove', to)
      touch('pointerup', to)
    }
    push(40)
    expect(toasts()[0]!.style.getPropertyValue('--dx')).toBe('0px')
    push(120)
    expect(toasts()).toHaveLength(0)
  })

  it('shows two on a narrow screen', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width'), addEventListener() {}, removeEventListener() {} }))
    page()
    raise(() => ['A', 'B', 'C'].forEach((text) => message.info(text)))
    expect(texts()).toEqual(['A', 'B'])
  })

  it('lives in the modal dialog on top without being drawn anew, and comes back when that closes or is taken away', async () => {
    function Page({ dialog }: { dialog: 'open' | 'closed' | 'gone' }) {
      return <StrictMode><IToast />{dialog !== 'gone' && <IModal open={dialog === 'open'} title="Edit">Text</IModal>}</StrictMode>
    }
    const { rerender } = render(<Page dialog="closed" />)
    raise(() => message.error('Failed'))
    const el = toasts()[0]!
    rerender(<Page dialog="open" />)
    await pass(1)
    expect(el.closest('dialog')).not.toBeNull()
    // Escape on the message is not for the dialog.
    raise(() => message.error('Another'))
    fireEvent.keyDown(dismiss(1), { key: 'Escape' })
    expect([texts(), document.querySelector('dialog')!.open]).toEqual([['Failed'], true])
    rerender(<Page dialog="closed" />)
    await pass(1)
    expect([el.isConnected, el.closest('dialog')]).toEqual([true, null])
    rerender(<Page dialog="open" />)
    await pass(1)
    rerender(<Page dialog="gone" />)
    await pass(1)
    expect([el.isConnected, el.closest('dialog')]).toEqual([true, null])
  })

  it('is not lost with a dialog that leaves the page without closing', async () => {
    const page = (open: boolean) => <><IToast />{open && <div><dialog open>Native</dialog></div>}</>
    const { rerender } = render(page(true))
    raise(() => message.error('Failed'))
    expect(toasts()[0]!.closest('dialog')).not.toBeNull()
    rerender(page(false))
    await pass(1)
    expect([toasts().length, toasts()[0]?.closest('dialog')]).toEqual([1, null])
  })

  it('takes everything with it when it goes, and shows what is left when it comes back', async () => {
    const { unmount, container } = page()
    raise(() => (message.error('Failed'), message.info('Late')))
    unmount()
    expect(document.querySelector('.i-toast')).toBeNull()
    expect([...document.body.children]).toEqual([container])
    await pass(1)
    page()
    expect(texts()).toEqual(['Failed', 'Late'])
  })

  it('has texts of the page, and attributes for the host', () => {
    render(<IspaProvider t={(key, fallback) => (key === 'ispa.toast.dismiss' ? 'Đóng' : fallback)}><IToast id="messages" className="own" /></IspaProvider>)
    raise(() => message.info('A'))
    expect(screen.getByRole('button', { name: 'Đóng' }).closest('#messages.own')).not.toBeNull()
  })

  it('can be raised in an effect of a page under StrictMode', () => {
    function Page() {
      const [name] = useState('Ada')
      useEffect(() => message.info({ content: name, key: 'hello', duration: 0 }), [name])
      return null
    }
    render(<StrictMode><Page /><IToast /></StrictMode>)
    expect(texts()).toEqual(['Ada'])
  })
})
