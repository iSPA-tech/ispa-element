import { afterEach, describe, expect, it, vi } from 'vitest'
import { followTopDialog, raiseHost } from '../src/top-dialog.ts'

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const dialog = (id: string) => {
  const el = document.createElement('dialog')
  el.id = id
  document.body.append(el)
  return el
}
afterEach(() => {
  document.body.innerHTML = ''
})

describe('followTopDialog', () => {
  it('gives the dialog opened last, then the one under it, then null', async () => {
    const first = dialog('first')
    const second = dialog('second')
    const seen = vi.fn()
    const stop = followTopDialog(seen)
    expect(seen).toHaveBeenLastCalledWith(null)
    // Opened against the order of the document.
    second.setAttribute('open', '')
    await settle()
    first.setAttribute('open', '')
    await settle()
    expect(seen).toHaveBeenLastCalledWith(first)
    first.removeAttribute('open')
    await settle()
    expect(seen).toHaveBeenLastCalledWith(second)
    second.removeAttribute('open')
    await settle()
    expect(seen).toHaveBeenLastCalledWith(null)
    stop()
    seen.mockClear()
    first.setAttribute('open', '')
    await settle()
    expect(seen).not.toHaveBeenCalled()
  })

  it('raiseHost shows the host as a manual popover inside a dialog only', () => {
    const host = document.createElement('div')
    raiseHost(host, true)
    // A browser without popovers: left as it is, or it would be hidden.
    expect(host.hasAttribute('popover')).toBe(false)
    host.showPopover = vi.fn()
    host.matches = () => false
    raiseHost(host, true)
    expect(host.getAttribute('popover')).toBe('manual')
    expect(host.showPopover).toHaveBeenCalledOnce()
    raiseHost(host, false)
    expect(host.hasAttribute('popover')).toBe(false)
  })
})
