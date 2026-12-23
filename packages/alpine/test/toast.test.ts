import './dialog-polyfill.ts'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { toast, toastQueue } from '../src/index.ts'
import { mount, flush } from './alpine.ts'
import { confirmDialog } from '../src/confirm.ts'

afterEach(() => {
  toastQueue().clear()
  document.body.innerHTML = ''
})

const hostMarkup = `
  <div x-data="ispaToast()" x-on:focusin="onFocusIn($event)">
    <div role="status" aria-live="polite" data-part="announcer" x-text="polite"></div>
    <div role="alert" aria-live="assertive" data-part="announcer" x-text="assertive"></div>
    <template x-for="item in list" :key="item.id">
      <div data-part="toast" :data-id="item.id" :data-variant="item.variant" x-on:keydown.escape="dismiss(item.id)">
        <svg viewBox="0 0 20 20"><path :d="icon(item.variant)"></path></svg>
        <div data-part="content" x-text="item.content"></div>
        <template x-if="item.action"><button type="button" data-part="action" x-text="item.action.label" x-on:click="act(item)"></button></template>
        <button type="button" data-part="dismiss" x-on:click="dismiss(item.id)">Dismiss</button>
      </div>
    </template>
  </div>`

describe('ispaToast action', () => {
  it('shows the action before the dismiss button, dispatches its event on window and dismisses', async () => {
    const host = await mount(hostMarkup)
    const seen: Event[] = []
    const listener = (e: Event) => seen.push(e)
    window.addEventListener('post-undo', listener)
    toast.success({ content: 'Post deleted', duration: 0, action: { label: 'Undo', event: 'post-undo' } })
    await flush()
    const buttons = Array.from(host.querySelectorAll<HTMLElement>('[data-part="toast"] button'))
    expect(buttons.map((b) => b.dataset.part)).toEqual(['action', 'dismiss'])
    expect(buttons[0]!.textContent).toBe('Undo')
    buttons[0]!.click()
    await flush()
    window.removeEventListener('post-undo', listener)
    expect(seen).toHaveLength(1)
    expect(host.querySelectorAll('[data-part="toast"]')).toHaveLength(0)
  })

  it('runs a function when one is given from script, and a toast without an action has no button', async () => {
    const host = await mount(hostMarkup)
    const onClick = vi.fn()
    toast.info({ content: 'With', duration: 0, action: { label: 'Go', onClick } })
    toast.info('Without', 0)
    await flush()
    expect(host.querySelectorAll('[data-part="action"]')).toHaveLength(1)
    host.querySelector<HTMLElement>('[data-part="action"]')!.click()
    await flush()
    expect(onClick).toHaveBeenCalledOnce()
    expect(Array.from(host.querySelectorAll('[data-part="content"]')).map((c) => c.textContent)).toEqual(['Without'])
  })
})

describe('ispaToast', () => {
  it('shows what the toast API raises and announces it', async () => {
    const host = await mount(hostMarkup)
    toast.success('Saved')
    toast.error({ content: 'Could not save', duration: 0, key: 'save' })
    await flush()
    const items = Array.from(host.querySelectorAll<HTMLElement>('[data-part="toast"]'))
    expect(items.map((t) => `${t.dataset.variant}:${t.querySelector('[data-part="content"]')!.textContent}`)).toEqual(['success:Saved', 'danger:Could not save'])
    expect(items[0]!.querySelector('path')!.getAttribute('d')).toMatch(/^M10 18a8 8/)
    const [polite, assertive] = Array.from(host.querySelectorAll('[data-part="announcer"]'))
    expect(polite!.textContent).toBe('Saved')
    expect(assertive!.textContent).toBe('Could not save')
  })

  it('dismisses from the button and from the API', async () => {
    const host = await mount(hostMarkup)
    const close = toast.info('One', 0)
    toast.info({ content: 'Two', duration: 0, key: 'two' })
    await flush()
    host.querySelector<HTMLElement>('[data-part="dismiss"]')!.click()
    await flush()
    expect(Array.from(host.querySelectorAll('[data-part="content"]')).map((c) => c.textContent)).toEqual(['Two'])
    close()
    toast.destroy('two')
    await flush()
    expect(host.querySelectorAll('[data-part="toast"]')).toHaveLength(0)
  })

  it('moves the focus to the next message when the focused one is dismissed', async () => {
    const host = await mount(hostMarkup)
    toast.info('One', 0)
    toast.info('Two', 0)
    await flush()
    const buttons = () => Array.from(host.querySelectorAll<HTMLElement>('[data-part="dismiss"]'))
    buttons()[0]!.focus()
    buttons()[0]!.click()
    await flush()
    expect(document.activeElement).toBe(buttons()[0])
    expect(buttons()).toHaveLength(1)
  })

  it('exposes the API as the $ispaToast magic', async () => {
    const host = await mount(`${hostMarkup}<button x-data type="button" id="raise" x-on:click="$ispaToast.warning('Careful', 0)">Raise</button>`)
    host.querySelector<HTMLElement>('#raise')!.click()
    await flush()
    expect(host.querySelector('[data-part="toast"]')!.getAttribute('data-variant')).toBe('warning')
  })

  it('moves into the modal dialog on top and back, also when the dialog leaves the page', async () => {
    await mount(hostMarkup)
    const el = document.querySelector<HTMLElement>('[x-data="ispaToast()"]')!
    const home = el.parentNode
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    dialog.setAttribute('open', '')
    await flush()
    expect(el.parentNode).toBe(dialog)
    toast.error('Could not save', 0)
    await flush()
    expect(dialog.querySelectorAll('[data-part="toast"]').length).toBeGreaterThan(0)
    dialog.removeAttribute('open')
    await flush()
    expect(el.parentNode).toBe(home)
    // `$ispaConfirm` removes its dialog in the same moment it closes.
    const answer = confirmDialog({ content: 'Sure?' })
    await flush()
    expect(el.closest('dialog')).not.toBeNull()
    document.querySelector<HTMLElement>('.i-confirm [data-part="cancel"]')!.click()
    await answer
    await flush()
    expect(el.parentNode).toBe(home)
    toast.info('Still here', 0)
    await flush()
    expect(el.textContent).toContain('Still here')
  })

  it('announces every message of one tick', async () => {
    const host = await mount(hostMarkup)
    toast.success('First saved', 0)
    toast.info('Second thing', 0)
    await flush()
    const region = host.querySelector('[aria-live="polite"]')!
    expect(region.textContent).toBe('First saved')
    await vi.waitFor(() => expect(region.textContent).toBe('Second thing'))
  })
})
