// @vitest-environment jsdom
import '../../html/test/setup.ts'
import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IModal } from '../src/index.ts'
// The components load this script when they mount. Loaded here first, no case has to wait for the disk.
import '@ispa-tech/element-html'

const tick = () => new Promise((resolve) => setTimeout(resolve, 5))
let settle: (answer?: unknown) => void
let modal: ReturnType<typeof mount>
let reject: (reason: Error) => void
const oncancel = vi.fn()
const props = $state({
  open: true, title: 'Rename', confirmLoading: false, oncancel,
  onok: () => new Promise((resolve, no) => ([settle, reject] = [resolve, no])),
})
const dialog = () => document.querySelector('dialog')!
const pressOk = () => [...dialog().querySelectorAll('button')].find((button) => button.textContent!.trim() === 'OK')!.click()
const show = (open: boolean) => {
  props.open = open
  flushSync()
}

beforeEach(() => {
  oncancel.mockClear()
  props.open = true
  props.confirmLoading = false
  modal = mount(IModal, { target: document.body, props })
  flushSync()
})
afterEach(() => void unmount(modal))

it('closes when the promise of OK fulfils', async () => {
  pressOk()
  await tick()
  expect(dialog().open).toBe(true)
  settle()
  await tick()
  expect(dialog().open).toBe(false)
})

it('stays open when an OK of before it was closed and opened again fulfils late', async () => {
  pressOk()
  show(false)
  expect(dialog().open).toBe(false)
  show(true)
  settle()
  await tick()
  expect(dialog().open).toBe(true)
  // The next OK closes it as usual.
  pressOk()
  settle()
  await tick()
  expect(dialog().open).toBe(false)
})

describe('while OK is being saved', () => {
  const button = (name: string) => [...dialog().querySelectorAll('button')].find((el) => (el.getAttribute('aria-label') ?? el.textContent!.trim()) === name)!
  const escape = () => {
    const key = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    dialog().dispatchEvent(key)
    // The browser asks the dialog when the page left the key alone.
    if (!key.defaultPrevented && dialog().dispatchEvent(new Event('cancel', { cancelable: true }))) dialog().close()
  }
  const ways: Record<string, () => void> = {
    Cancel: () => button('Cancel').click(),
    'the corner button': () => button('Close').click(),
    Escape: escape,
    'the cancel event of the browser': () => void (dialog().dispatchEvent(new Event('cancel', { cancelable: true })) && dialog().close()),
    'a press on the dark area': () => {
      const mask = dialog().querySelector('.ispa-modal__layout')!
      mask.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
      mask.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    },
  }
  // A rejection of `onok` is an answer (stay open) and not an error of the component: nothing is left unhandled.
  const rejectOk = async () => {
    const seen = vi.fn()
    process.on('unhandledRejection', seen)
    reject(new Error('no'))
    await tick()
    await new Promise((resolve) => setTimeout(resolve))
    process.off('unhandledRejection', seen)
    expect(seen).not.toHaveBeenCalled()
  }
  // The script of the tags comes a moment after the component.
  beforeEach(() => vi.waitFor(() => expect(customElements.get('ispa-dialog')).toBeTruthy()))

  for (const [name, way] of Object.entries(ways)) {
    it(`${name} does not close it, and does again after a rejection`, async () => {
      pressOk()
      flushSync()
      way()
      await tick()
      expect(dialog().open).toBe(true)
      expect(oncancel).not.toHaveBeenCalled()
      await rejectOk()
      expect(dialog().open).toBe(true)
      way()
      await tick()
      expect(oncancel).toHaveBeenCalledTimes(1)
      expect(dialog().open).toBe(false)
    })

    it(`${name} does not close it while confirmLoading is on`, async () => {
      props.confirmLoading = true
      flushSync()
      way()
      await tick()
      expect(dialog().open).toBe(true)
      expect(oncancel).not.toHaveBeenCalled()
      props.confirmLoading = false
      flushSync()
      way()
      await tick()
      expect(dialog().open).toBe(false)
    })
  }

  it('Cancel and the corner button are disabled until the promise settles', async () => {
    expect(button('Cancel').disabled || button('Close').disabled).toBe(false)
    pressOk()
    flushSync()
    expect(button('Cancel').disabled && button('Close').disabled).toBe(true)
    settle(false)
    await tick()
    expect(dialog().open).toBe(true)
    expect(button('Cancel').disabled || button('Close').disabled).toBe(false)
  })

  it('the page can still close it', async () => {
    pressOk()
    show(false)
    expect(dialog().open).toBe(false)
    settle()
    await tick()
    expect(dialog().open).toBe(false)
  })
})
