import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ispaCollapse } from '../src/collapse.ts'
import { ispaFormSummary } from '../src/form-summary.ts'
import { ispaTabs } from '../src/tabs.ts'
import { flush, mount } from './alpine.ts'

// The coordinator registers these in `src/index.ts`; the test registers them itself.
Alpine.data('ispaFormSummary', ispaFormSummary)
Alpine.data('ispaCollapse', ispaCollapse)
Alpine.data('ispaTabs', ispaTabs)

afterEach(() => {
  document.body.innerHTML = ''
})

const summary = `
  <section x-data="ispaFormSummary" data-part="summary" aria-labelledby="t">
    <h2 id="t" tabindex="-1" data-part="summary-title">Please fix these fields</h2>
    <ul>
      <li><a href="#title" data-field="title" data-part="summary-link">Title</a>: Required</li>
      <li><a href="#user.email" data-field="user.email" data-part="summary-link">Email</a>: Not valid</li>
      <li><a href="#slug" data-field="slug" data-part="summary-link">Slug</a>: Required</li>
      <li><a href="#card" data-field="card" data-part="summary-link">Card</a>: Required</li>
    </ul>
  </section>`

const page = `
  <form>
    ${summary}
    <input id="input-1" name="title">
    <input id="input-2" name="user[email]">
    <div x-data="ispaCollapse()">
      <details data-part="panel" data-key="more"><summary>More</summary><input id="input-3" name="slug"></details>
    </div>
    <div x-data="ispaTabs({ value: 'a', keys: ['a', 'b'] })">
      <div role="tablist"><a role="tab" id="ta" aria-controls="pa" data-key="a" aria-selected="true">A</a><a role="tab" id="tb" aria-controls="pb" data-key="b" aria-selected="false">B</a></div>
      <div role="tabpanel" id="pa" aria-labelledby="ta">A body</div>
      <div role="tabpanel" id="pb" aria-labelledby="tb" hidden><input id="input-4" name="card"></div>
    </div>
  </form>`

describe('ispaFormSummary', () => {
  it('focuses the heading on load and points each link at the id of its control', async () => {
    const host = await mount(page)
    // Alpine runs `$nextTick` from a timer, which a busy machine can delay.
    await vi.waitFor(() => expect(document.activeElement).toBe(host.querySelector('[data-part="summary-title"]')))
    const hrefs = Array.from(host.querySelectorAll('a[data-field]')).map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(['#input-1', '#input-2', '#input-3', '#input-4'])
  })

  it('a link focuses its field, matching bracket names to dot paths', async () => {
    const host = await mount(page)
    host.querySelectorAll<HTMLElement>('a[data-field]')[1]!.click()
    await flush()
    expect(document.activeElement?.id).toBe('input-2')
  })

  it('opens the closed panel and chooses the inactive tab that hold the field', async () => {
    const host = await mount(page)
    const links = host.querySelectorAll<HTMLElement>('a[data-field]')
    links[2]!.click()
    await flush()
    expect(host.querySelector('details')!.open).toBe(true)
    links[3]!.click()
    await flush()
    expect(host.querySelector<HTMLElement>('#pb')!.hidden).toBe(false)
    expect(host.querySelector('#tb')!.getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement?.id).toBe('input-4')
  })

  it('leaves a link alone when it finds no control', async () => {
    const host = await mount(`<form>${summary}</form>`)
    const link = host.querySelector<HTMLAnchorElement>('a[data-field]')!
    expect(link.getAttribute('href')).toBe('#title')
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    link.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('finds a control that has no named field: a switch, an upload, a select with a search box', async () => {
    const host = await mount(`
      <form>
        ${summary}
        <div data-field="title"><div data-part="label"><button type="button" id="help">?</button></div><div data-part="control"><input type="hidden" name="title"><button type="button" role="switch" id="s"></button></div></div>
        <div data-field="user.email"><div data-part="control"><input type="file" name="user[email]" hidden tabindex="-1"><button type="button" id="choose">Choose</button></div></div>
        <input role="combobox" id="combo" data-field="slug">
      </form>`)
    const links = [...host.querySelectorAll<HTMLElement>('a[data-field]')]
    expect(links.slice(0, 3).map((a) => a.getAttribute('href'))).toEqual(['#s', '#choose', '#combo'])
    for (const [i, id] of ['s', 'choose', 'combo'].entries()) {
      links[i]!.click()
      await flush()
      expect(document.activeElement?.id).toBe(id)
    }
  })
})
