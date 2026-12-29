import { afterEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = (variant = 'unsaved') =>
  `<div id="bar" x-data="ispaActionBar({ variant: '${variant}' })" x-on:ispa-action-bar.window="update($event.detail)" hidden inert data-selected-label="{n} selected"><p data-part="message">You have unsaved changes</p></div>`

const send = (detail: Record<string, unknown>) => window.dispatchEvent(new CustomEvent('ispa-action-bar', { detail }))

describe('ispaActionBar', () => {
  it('opens and closes by event, toggling hidden and inert together', async () => {
    const host = await mount(html())
    const root = host.firstElementChild as HTMLElement
    send({ open: true })
    await flush()
    expect(root.hasAttribute('hidden')).toBe(false)
    expect(root.hasAttribute('inert')).toBe(false)
    send({ open: false })
    await flush()
    expect(root.hasAttribute('hidden')).toBe(true)
    expect(root.hasAttribute('inert')).toBe(true)
  })

  it('bulk rewrites the message from the count', async () => {
    const host = await mount(html('bulk'))
    send({ open: true, count: 4 })
    await flush()
    expect(host.querySelector('[data-part="message"]')!.textContent).toBe('4 selected')
    send({ open: true, count: 0 })
    await flush()
    expect(host.querySelector('[data-part="message"]')!.textContent).toBe('0 selected')
  })

  it('publishes the height it takes and hands the focus back when it closes', async () => {
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.isConnected && !this.hidden ? 60 : 0
    })
    const offset = () => document.documentElement.style.getPropertyValue('--ispa-action-bar-offset')
    const host = await mount(`<button id="row">Row</button>${html().replace('</p>', '</p><button id="save">Save</button>')}`)
    expect(offset()).toBe('')
    send({ open: true })
    await flush()
    expect(offset()).toBe('72px')
    document.getElementById('row')!.focus()
    document.getElementById('save')!.focus()
    send({ open: false })
    await flush()
    expect(document.activeElement!.id).toBe('row')
    send({ open: true })
    await flush()
    host.remove()
    await flush()
    expect(offset()).toBe('')
    height.mockRestore()
  })

  it('ignores an event meant for another bar', async () => {
    const host = await mount(html())
    send({ open: true, id: 'other' })
    await flush()
    expect(host.firstElementChild!.hasAttribute('hidden')).toBe(true)
    send({ open: true, id: 'bar' })
    await flush()
    expect(host.firstElementChild!.hasAttribute('hidden')).toBe(false)
  })

  it('does not take focus and ignores Escape', async () => {
    const host = await mount(html())
    send({ open: true })
    await flush()
    expect(document.activeElement).toBe(document.body)
    host.firstElementChild!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flush()
    expect(host.firstElementChild!.hasAttribute('hidden')).toBe(false)
  })

  it("a count leaves the page's own message alone", async () => {
    const host = await mount(html('bulk').replace('hidden inert', 'hidden inert data-own-message').replace('You have unsaved changes', '<strong>3 posts</strong> will be archived'))
    send({ open: true, count: 4 })
    await flush()
    expect(host.querySelector('[data-part="message"]')!.innerHTML).toBe('<strong>3 posts</strong> will be archived')
  })
})
