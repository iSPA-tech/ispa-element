import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import './dialog-polyfill.ts'
import { confirmDialog, confirmDirective } from '../src/confirm.ts'
import { flush, mount } from './alpine.ts'

Alpine.magic('ispaConfirm', () => confirmDialog)
Alpine.directive('ispa-confirm', confirmDirective)

afterEach(() => {
  document.body.innerHTML = ''
  delete document.documentElement.dataset.ispaStrings
})

const dialog = () => document.querySelector<HTMLDialogElement>('dialog[role="alertdialog"]')
const button = (part: string) => dialog()!.querySelector<HTMLElement>(`[data-part="${part}"]`)!
const press = (key = 'Escape') => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

describe('confirmDialog', () => {
  it('shows an alert dialog, with `danger` and the focus on Cancel, and resolves true on OK', async () => {
    const host = await mount('<button type="button" id="opener">Opener</button>')
    const opener = host.querySelector<HTMLElement>('#opener')!
    opener.focus()
    const answer = confirmDialog({ title: 'Delete this post?', content: 'It cannot be restored.', okText: 'Delete', cancelText: 'Keep it', danger: true })
    await flush()
    expect(dialog()!.hasAttribute('open')).toBe(true)
    expect(dialog()!.getAttribute('aria-labelledby')).toBe(button('title').id)
    expect(dialog()!.getAttribute('aria-describedby')).toBe(button('content').id)
    expect(button('title').textContent).toBe('Delete this post?')
    expect(button('content').textContent).toBe('It cannot be restored.')
    expect(button('ok').textContent).toBe('Delete')
    expect(button('cancel').textContent).toBe('Keep it')
    expect(button('ok').className).toContain('bg-danger')
    expect(document.activeElement).toBe(button('cancel'))
    button('ok').click()
    await expect(answer).resolves.toBe(true)
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('resolves false on Cancel and on Escape, and takes the default texts from the page strings', async () => {
    await mount('')
    const first = confirmDialog({ title: 'Sure?' })
    await flush()
    expect(button('ok').textContent).toBe('OK')
    expect(button('cancel').textContent).toBe('Cancel')
    expect(document.activeElement).toBe(button('ok'))
    button('cancel').click()
    await expect(first).resolves.toBe(false)

    document.documentElement.dataset.ispaStrings = JSON.stringify({ 'confirm.ok': 'Đồng ý', 'confirm.cancel': 'Hủy' })
    const second = confirmDialog({ title: 'Sure?' })
    await flush()
    expect(button('ok').textContent).toBe('Đồng ý')
    expect(button('cancel').textContent).toBe('Hủy')
    press()
    await expect(second).resolves.toBe(false)
    expect(dialog()).toBeNull()
  })

  it('does not let the browser close it on its own (cancel is prevented and answers false)', async () => {
    await mount('')
    const answer = confirmDialog({ title: 'Sure?' })
    await flush()
    const native = new Event('cancel', { cancelable: true })
    dialog()!.dispatchEvent(native)
    expect(native.defaultPrevented).toBe(true)
    await expect(answer).resolves.toBe(false)
  })

  it('$ispaConfirm resolves true and false', async () => {
    const host = await mount(`
      <div x-data="{ answer: null }">
        <button type="button" id="ask" x-on:click="$ispaConfirm({ title: 'Publish?' }).then((v) => answer = v)">Ask</button>
        <p id="answer" x-text="String(answer)"></p>
      </div>`)
    host.querySelector<HTMLElement>('#ask')!.click()
    await flush()
    button('ok').click()
    await flush()
    expect(host.querySelector('#answer')!.textContent).toBe('true')
    host.querySelector<HTMLElement>('#ask')!.click()
    await flush()
    button('cancel').click()
    await flush()
    expect(host.querySelector('#answer')!.textContent).toBe('false')
  })
})

describe('x-ispa-confirm', () => {
  it('asks before a submit button submits its form, and submits only after OK', async () => {
    const host = await mount(`
      <form id="form"><button type="submit" id="go" x-ispa-confirm="'Delete this post?'">Delete</button></form>`)
    const submitted = vi.fn((event: Event) => event.preventDefault())
    host.querySelector('#form')!.addEventListener('submit', submitted)
    host.querySelector<HTMLElement>('#go')!.click()
    await flush()
    expect(dialog()).not.toBeNull()
    expect(button('content').textContent).toBe('Delete this post?')
    expect(submitted).not.toHaveBeenCalled()
    button('cancel').click()
    await flush()
    expect(submitted).not.toHaveBeenCalled()

    host.querySelector<HTMLElement>('#go')!.click()
    await flush()
    button('ok').click()
    await flush()
    expect(submitted).toHaveBeenCalledTimes(1)
  })

  it('asks before a link navigates, and takes an unquoted message as text', async () => {
    const host = await mount('<a href="/delete/3" id="link" x-ispa-confirm="Remove this item?">Remove</a>')
    const link = host.querySelector<HTMLElement>('#link')!
    const reached: boolean[] = []
    link.addEventListener('click', (event) => {
      reached.push(event.defaultPrevented)
      event.preventDefault()
    })
    link.click()
    await flush()
    expect(button('content').textContent).toBe('Remove this item?')
    expect(reached).toEqual([])
    button('ok').click()
    await flush()
    // The click came through once, not prevented by the directive.
    expect(reached).toEqual([false])
    // The next click asks again.
    link.click()
    await flush()
    expect(dialog()).not.toBeNull()
    button('cancel').click()
    await flush()
    expect(reached).toEqual([false])
  })

  it('takes a one-word message as text when the page has no such name, and as data when it has', async () => {
    const host = await mount('<div x-data="{ question: \'Archive it?\' }"><button type="button" id="word" x-ispa-confirm="Delete">x</button><button type="button" id="name" x-ispa-confirm="question">x</button></div>')
    host.querySelector<HTMLElement>('#word')!.click()
    await flush()
    expect(button('content').textContent).toBe('Delete')
    button('cancel').click()
    await flush()
    host.querySelector<HTMLElement>('#name')!.click()
    await flush()
    expect(button('content').textContent).toBe('Archive it?')
    button('cancel').click()
    await flush()
  })
})
