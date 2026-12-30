// @vitest-environment jsdom
import { flushSync, mount, unmount } from 'svelte'
import { expect, it, vi } from 'vitest'
import { IInput, IPagination, ITextarea } from '../src/index.ts'

// The select, the pickers and the editable text are the tags of packages/html, whose tests have them.
it.each([['composing', { isComposing: true, keyCode: 229 }], ['Safari, after compositionend', { isComposing: false, keyCode: 229 }]])('Enter of an input method does not search or change the page (%s)', (_name, init) => {
  const heard = vi.fn()
  const apps = [mount(IInput, { target: document.body, props: { type: 'search', value: 'Đặng', onsearch: heard } }), mount(IPagination, { target: document.body, props: { simple: true, total: 100, onchange: heard } })]
  flushSync()
  const [field, page] = document.querySelectorAll('input')
  page!.value = '3'
  for (const el of [field!, page!]) el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...init }))
  expect(heard).not.toHaveBeenCalled()
  field!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  expect(heard).toHaveBeenCalledWith('Đặng')
  apps.forEach((app) => void unmount(app))
  document.body.innerHTML = ''
})

it('counts a letter with its marks apart as one', () => {
  const value = 'Đặng'.normalize('NFD')
  const apps = [mount(IInput, { target: document.body, props: { showCount: true, value } }), mount(ITextarea, { target: document.body, props: { showCount: true, value } })]
  flushSync()
  expect([...document.querySelectorAll('[class$="__count"]')].map((el) => el.textContent)).toEqual(['4', '4'])
  apps.forEach((app) => void unmount(app))
  document.body.innerHTML = ''
})
