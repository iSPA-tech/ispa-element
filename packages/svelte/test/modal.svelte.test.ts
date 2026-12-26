// @vitest-environment jsdom
import '../../html/test/setup.ts'
import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { IModal } from '../src/index.ts'

const tick = () => new Promise((resolve) => setTimeout(resolve, 5))
let settle: (answer?: unknown) => void
let modal: ReturnType<typeof mount>
const props = $state({ open: true, title: 'Rename', onok: () => new Promise((resolve) => (settle = resolve)) })
const dialog = () => document.querySelector('dialog')!
const pressOk = () => [...dialog().querySelectorAll('button')].find((button) => button.textContent!.trim() === 'OK')!.click()
const show = (open: boolean) => {
  props.open = open
  flushSync()
}

beforeEach(() => {
  props.open = true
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
