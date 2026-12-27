// @vitest-environment jsdom
import { createRawSnippet, flushSync, mount, unmount } from 'svelte'
import { expect, it, vi } from 'vitest'
import { IActionBar } from '../src/index.ts'

it('publishes the height it takes and hands the focus back when it closes', () => {
  const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.isConnected && !this.hidden ? 60 : 0
  })
  const offset = () => document.documentElement.style.getPropertyValue('--ispa-action-bar-offset')
  document.body.innerHTML = '<button id="row">Row</button>'
  const props = $state({ open: true, actions: createRawSnippet(() => ({ render: () => '<button id="save">Save</button>' })) })
  const bar = mount(IActionBar, { target: document.body, props })
  flushSync()
  expect(offset()).toBe('72px')
  document.getElementById('row')!.focus()
  document.getElementById('save')!.focus()
  props.open = false
  flushSync()
  expect(document.activeElement!.id).toBe('row')
  void unmount(bar)
  flushSync()
  expect(offset()).toBe('')
  height.mockRestore()
})
