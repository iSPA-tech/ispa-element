import { afterEach, describe, expect, it } from 'vitest'
import { toast, toastQueue } from '../src/index.ts'
import { mount, flush } from './alpine.ts'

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
        <button type="button" data-part="dismiss" x-on:click="dismiss(item.id)">Dismiss</button>
      </div>
    </template>
  </div>`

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
})
