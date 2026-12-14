import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ispaDropdown } from '../src/dropdown.ts'
import { openLayer, onEscape } from '../src/layers.ts'
import { ispaMenu } from '../src/menu.ts'
import { flush, mount } from './alpine.ts'

Alpine.data('ispaDropdown', ispaDropdown)
Alpine.data('ispaMenu', ispaMenu)

afterEach(() => {
  document.body.innerHTML = ''
})

const config = (extra: Record<string, unknown> = {}) =>
  JSON.stringify({ open: false, trigger: ['click'], placement: 'bottomLeft', disabled: false, enterDelay: 0.01, leaveDelay: 0.01, ...extra }).replace(/"/g, '&quot;')

const dropdown = (n = 1, extra: Record<string, unknown> = {}) => `
  <div x-data="ispaDropdown(${config(extra)})" data-root>
    <span data-part="trigger" class="contents"><button type="button" id="t${n}">Actions</button></span>
    <div data-part="panel" id="panel${n}" class="fixed top-0 left-0" hidden>
      <ul role="menu" tabindex="0" x-data="ispaMenu()">
        <li role="menuitem" data-key="edit" tabindex="-1">Edit</li>
        <li role="menuitem" data-key="copy" tabindex="-1" aria-disabled="true">Copy</li>
        <li role="separator"></li>
        <li role="menuitem" data-key="remove" tabindex="-1">Delete</li>
        <li role="menuitem" data-key="duplicate" tabindex="-1">Duplicate</li>
      </ul>
    </div>
  </div>`

const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
const pointerdown = (el: Element) => el.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }))
const panelOf = (host: Element, n = 1) => host.querySelector<HTMLElement>(`#panel${n}`)!
const item = (host: Element, key: string) => host.querySelector<HTMLElement>(`[data-key="${key}"]`)!

describe('ispaDropdown', () => {
  it('dropdown opens on Enter, moves with arrows and closes on Escape with focus back', async () => {
    const host = await mount(dropdown())
    const trigger = host.querySelector<HTMLElement>('#t1')!
    const panel = panelOf(host)
    expect(panel.hidden).toBe(true)
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    trigger.focus()
    press(trigger, 'Enter')
    await flush()
    expect(panel.hidden).toBe(false)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    // The first enabled item has the focus.
    expect(document.activeElement).toBe(item(host, 'edit'))

    // ArrowDown skips the disabled item; ArrowUp goes back; Home and End jump; a typed letter finds an item.
    press(document.activeElement!, 'ArrowDown')
    expect(document.activeElement).toBe(item(host, 'remove'))
    press(document.activeElement!, 'ArrowUp')
    expect(document.activeElement).toBe(item(host, 'edit'))
    press(document.activeElement!, 'End')
    expect(document.activeElement).toBe(item(host, 'duplicate'))
    press(document.activeElement!, 'Home')
    expect(document.activeElement).toBe(item(host, 'edit'))
    press(document.activeElement!, 'd')
    expect(document.activeElement).toBe(item(host, 'remove'))

    press(document.activeElement!, 'Escape')
    await flush()
    expect(panel.hidden).toBe(true)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger)
  })

  it('a click opens it and keeps the focus on the trigger; ArrowDown then moves into the menu', async () => {
    const host = await mount(dropdown())
    const trigger = host.querySelector<HTMLElement>('#t1')!
    trigger.focus()
    trigger.click()
    await flush()
    expect(panelOf(host).hidden).toBe(false)
    expect(document.activeElement).toBe(trigger)
    press(trigger, 'ArrowDown')
    expect(document.activeElement).toBe(item(host, 'edit'))
    // The trigger toggles it closed again.
    trigger.click()
    await flush()
    expect(panelOf(host).hidden).toBe(true)
  })

  it('closes on a press outside, on Tab, and on a click on an item (with the focus back on the trigger)', async () => {
    const host = await mount(dropdown())
    const trigger = host.querySelector<HTMLElement>('#t1')!
    const panel = panelOf(host)

    trigger.click()
    await flush()
    pointerdown(panel)
    await flush()
    expect(panel.hidden).toBe(false)
    pointerdown(document.body)
    await flush()
    expect(panel.hidden).toBe(true)

    trigger.click()
    await flush()
    press(trigger, 'Tab')
    await flush()
    expect(panel.hidden).toBe(true)

    // A disabled item gives no click and does not close it; an enabled one does, and the focus returns.
    trigger.click()
    await flush()
    item(host, 'copy').click()
    await flush()
    expect(panel.hidden).toBe(false)
    item(host, 'edit').focus()
    item(host, 'edit').click()
    await flush()
    expect(panel.hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
  })

  it('Enter on a menu item chooses it and closes the dropdown without opening it again', async () => {
    const host = await mount(dropdown())
    const trigger = host.querySelector<HTMLElement>('#t1')!
    const chosen: string[] = []
    host.addEventListener('menu-click', (e) => chosen.push((e as CustomEvent).detail.key))
    trigger.focus()
    press(trigger, 'ArrowDown')
    await flush()
    press(document.activeElement!, 'Enter')
    await flush()
    expect(chosen).toEqual(['edit'])
    expect(panelOf(host).hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
  })

  it('reports the open state in an open-change event and follows the bound value', async () => {
    const host = await mount(dropdown())
    const root = host.querySelector<HTMLElement>('[data-root]')!
    const seen: unknown[] = []
    root.addEventListener('open-change', (e) => seen.push((e as CustomEvent).detail))
    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    expect(seen).toEqual([true])
    ;(Alpine.$data(root) as { open: boolean }).open = false
    await flush()
    expect(panelOf(host).hidden).toBe(true)
    expect(seen).toEqual([true, false])
  })

  it('opens on hover after a short delay and closes after the pointer leaves', async () => {
    const host = await mount(dropdown(1, { trigger: ['hover'] }))
    const trigger = host.querySelector<HTMLElement>('#t1')!
    trigger.dispatchEvent(new MouseEvent('mouseenter'))
    await new Promise((resolve) => setTimeout(resolve, 80))
    expect(panelOf(host).hidden).toBe(false)
    // The pointer may cross to the panel.
    trigger.dispatchEvent(new MouseEvent('mouseleave'))
    panelOf(host).dispatchEvent(new MouseEvent('mouseenter'))
    await new Promise((resolve) => setTimeout(resolve, 80))
    expect(panelOf(host).hidden).toBe(false)
    panelOf(host).dispatchEvent(new MouseEvent('mouseleave'))
    await new Promise((resolve) => setTimeout(resolve, 80))
    expect(panelOf(host).hidden).toBe(true)
  })

  it('a right click opens a contextmenu dropdown and stops the browser menu', async () => {
    const host = await mount(dropdown(1, { trigger: ['contextmenu'] }))
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 30, clientY: 40 })
    host.querySelector('#t1')!.dispatchEvent(event)
    await flush()
    expect(event.defaultPrevented).toBe(true)
    expect(panelOf(host).hidden).toBe(false)
  })

  it('does nothing while disabled', async () => {
    const host = await mount(dropdown(1, { disabled: true }))
    host.querySelector<HTMLElement>('#t1')!.click()
    press(host.querySelector('#t1')!, 'Enter')
    await flush()
    expect(panelOf(host).hidden).toBe(true)
  })

  it('two instances have distinct ids on aria-controls', async () => {
    const host = await mount(dropdown(1) + dropdown(2))
    const one = host.querySelector('#t1')!.getAttribute('aria-controls')
    const two = host.querySelector('#t2')!.getAttribute('aria-controls')
    expect(one).toBe('panel1')
    expect(two).toBe('panel2')
    expect(one).not.toBe(two)
  })

  it('Escape closes only the topmost layer: a dropdown above another layer closes first', async () => {
    const host = await mount(dropdown())
    const lower = document.createElement('div')
    document.body.append(lower)
    const closeLower = vi.fn()
    const stopLayer = openLayer(lower)
    const stopEscape = onEscape(lower, closeLower)

    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    press(document.body, 'Escape')
    await flush()
    expect(panelOf(host).hidden).toBe(true)
    expect(closeLower).not.toHaveBeenCalled()
    press(document.body, 'Escape')
    expect(closeLower).toHaveBeenCalledTimes(1)
    stopEscape()
    stopLayer()
  })

  it('inside a modal dialog the panel stays a child of the dialog (its top layer), visible and clickable', async () => {
    const host = await mount(`<dialog open data-dialog>${dropdown()}</dialog>`)
    const dialog = host.querySelector('dialog')!
    const trigger = host.querySelector<HTMLElement>('#t1')!
    const chosen: string[] = []
    host.addEventListener('menu-click', (e) => chosen.push((e as CustomEvent).detail.key))
    trigger.click()
    await flush()
    const panel = panelOf(host)
    expect(panel.hidden).toBe(false)
    // Not moved to the body: a panel in the body is hidden behind a modal dialog.
    expect(panel.closest('dialog')).toBe(dialog)
    expect(panel.parentElement?.closest('dialog')).toBe(dialog)
    expect(panel.style.getPropertyValue('position')).toBe('fixed')
    item(host, 'edit').click()
    await flush()
    expect(chosen).toEqual(['edit'])
    expect(panel.hidden).toBe(true)
    // The dialog itself is still open: a press inside it is not an outside press for the dropdown.
    expect(dialog.hasAttribute('open')).toBe(true)
  })
})
