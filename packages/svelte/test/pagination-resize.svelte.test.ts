// @vitest-environment jsdom
import { flushSync, mount, unmount } from 'svelte'
import { expect, it, vi } from 'vitest'
import { IPagination } from '../src/index.ts'

const resize = (props: Record<string, unknown>, to: string) => {
  const onchange = vi.fn()
  const app = mount(IPagination, { target: document.body, props: { current: 5, total: 95, showSizeChanger: true, onchange, ...props } })
  flushSync()
  // The browser draws a list over this select; its value is still the one that counts.
  const select = document.querySelector('select')!
  select.value = to
  select.dispatchEvent(new Event('change', { bubbles: true }))
  flushSync()
  void unmount(app)
  document.body.innerHTML = ''
  return onchange.mock.calls
}

it('keeps the page after a new size, or with `keepOnResize="item"` the first item on screen', () => {
  expect(resize({}, '20')).toEqual([[5, 20]])
  expect(resize({}, '50')).toEqual([[2, 50]])
  expect(resize({ keepOnResize: 'item' }, '20')).toEqual([[3, 20]])
  expect(resize({ keepOnResize: 'item' }, '50')).toEqual([[1, 50]])
})

it('never goes past the end, and says nothing for the size that is on', () => {
  for (const keepOnResize of ['item', 'page']) {
    expect(resize({ keepOnResize, current: 10 }, '20')).toEqual([[5, 20]])
    expect(resize({ keepOnResize, current: 9, total: 12 }, '20')).toEqual([[1, 20]])
    expect(resize({ keepOnResize, total: 0 }, '20')).toEqual([[1, 20]])
    expect(resize({ keepOnResize }, '10')).toEqual([])
  }
})
