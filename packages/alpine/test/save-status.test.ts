import { afterEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

const html = (state = 'idle', extra = '') => `
<div id="draft" data-state="${state}" x-data='ispaSaveStatus({ state: "${state}", ${extra} locale: "en" })'
  data-labels='{"saved":"Saved","savedAt":"Saved {time}","error":"Could not save"}'
  x-bind:data-state="state" x-on:ispa-save-status.window="update($event.detail)">
  <span data-part="saving" x-show="state === 'saving'">Saving…</span>
  <span role="status"><span data-part="text" x-show="statusText !== ''" x-text="statusText"></span></span>
  <button type="button" data-part="retry" x-show="state === 'error'" x-on:click="retry()">Retry</button>
</div>`

const drive = (detail: Record<string, unknown>) => window.dispatchEvent(new CustomEvent('ispa-save-status', { detail }))
const text = (host: HTMLElement) => host.querySelector('[role="status"]')!.textContent!.trim()

describe('ispaSaveStatus', () => {
  it('idle and saving put nothing in the live region', async () => {
    const host = await mount(html('saving'))
    expect(text(host)).toBe('')
    expect((host.querySelector('[data-part="saving"]') as HTMLElement).style.display).not.toBe('none')
  })

  it('follows the window event for its own id', async () => {
    const host = await mount(html())
    const root = host.firstElementChild as HTMLElement
    drive({ id: 'draft', state: 'saved' })
    await flush()
    expect(root.dataset.state).toBe('saved')
    expect(text(host)).toBe('Saved')
    drive({ id: 'draft', state: 'error' })
    await flush()
    expect(text(host)).toBe('Could not save')
    expect((host.querySelector('[data-part="retry"]') as HTMLElement).style.display).not.toBe('none')
  })

  it('ignores an event for another id, a missing id and an unknown state', async () => {
    const host = await mount(html())
    drive({ id: 'other', state: 'saved' })
    drive({ state: 'saved' })
    drive({ id: 'draft', state: 'exploded' })
    await flush()
    expect((host.firstElementChild as HTMLElement).dataset.state).toBe('idle')
  })

  it('says how long ago it was saved', async () => {
    const host = await mount(html())
    drive({ id: 'draft', state: 'saved', savedAt: Date.now() - 2 * 60_000 })
    await flush()
    expect(text(host)).toBe('Saved 2 minutes ago')
  })

  it('Retry raises ispa-save-status-retry on the root', async () => {
    const host = await mount(html('error'))
    const seen = vi.fn()
    host.firstElementChild!.addEventListener('ispa-save-status-retry', seen)
    ;(host.querySelector('[data-part="retry"]') as HTMLElement).click()
    expect(seen).toHaveBeenCalledTimes(1)
  })
})
