import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaPopover } from '../src/popover.ts'
import { flush, mount } from './alpine.ts'

Alpine.data('ispaPopover', ispaPopover)

afterEach(() => {
  document.body.innerHTML = ''
})

const wait = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms))
const config = (extra: Record<string, unknown>) =>
  JSON.stringify({ open: false, placement: 'top', enterDelay: 0.01, leaveDelay: 0.01, disabled: false, ...extra }).replace(/"/g, '&quot;')

const tooltip = (n = 1, trigger = `<button type="button" id="t${n}">Copy</button>`) => `
  <div x-data="ispaPopover(${config({ trigger: ['hover', 'focus'], describe: true, offset: 6 })})" data-root>
    <span data-part="trigger" class="inline-flex">${trigger}</span>
    <div data-part="panel" id="tip${n}" role="tooltip" hidden>Copy the link</div>
  </div>`

const popover = (n = 1, names: string[] = ['click']) => `
  <div x-data="ispaPopover(${config({ trigger: names, describe: false, haspopup: 'dialog', offset: 8 })})" data-root>
    <span data-part="trigger" class="contents"><button type="button" id="t${n}">Open</button></span>
    <div data-part="panel" id="pop${n}" role="dialog" hidden><button type="button" id="inside${n}">Close</button></div>
  </div>`

const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
const pointerdown = (el: Element) => el.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }))
const tip = (host: Element, n = 1) => host.querySelector<HTMLElement>(`#tip${n}`)!
const pop = (host: Element, n = 1) => host.querySelector<HTMLElement>(`#pop${n}`)!

describe('tooltip (ispaPopover with hover and focus)', () => {
  it('is linked to the trigger with aria-describedby, opens on hover and closes when the pointer leaves', async () => {
    const host = await mount(tooltip())
    const trigger = host.querySelector<HTMLElement>('#t1')!
    expect(trigger.getAttribute('aria-describedby')).toBe('tip1')
    expect(tip(host).hidden).toBe(true)

    trigger.dispatchEvent(new MouseEvent('mouseenter'))
    await wait()
    expect(tip(host).hidden).toBe(false)
    trigger.dispatchEvent(new MouseEvent('mouseleave'))
    await wait()
    expect(tip(host).hidden).toBe(true)
  })

  it('opens at once on keyboard focus; Escape closes it while the focus stays on the trigger', async () => {
    const host = await mount(tooltip())
    const trigger = host.querySelector<HTMLElement>('#t1')!
    trigger.focus()
    await flush()
    expect(tip(host).hidden).toBe(false)
    press(trigger, 'Escape')
    await flush()
    expect(tip(host).hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
    // Blur closes it as well.
    trigger.blur()
    trigger.focus()
    await flush()
    expect(tip(host).hidden).toBe(false)
    trigger.blur()
    await wait()
    expect(tip(host).hidden).toBe(true)
  })

  it('stays open while the pointer is on the tooltip itself', async () => {
    const host = await mount(tooltip())
    const trigger = host.querySelector<HTMLElement>('#t1')!
    trigger.dispatchEvent(new MouseEvent('mouseenter'))
    await wait()
    trigger.dispatchEvent(new MouseEvent('mouseleave'))
    tip(host).dispatchEvent(new MouseEvent('mouseenter'))
    await wait()
    expect(tip(host).hidden).toBe(false)
  })

  it('a disabled control is wrapped in a focusable span that takes the focus and describes itself', async () => {
    const host = await mount(tooltip(1, '<button type="button" id="t1" disabled>Delete the site</button>'))
    const wrapper = host.querySelector<HTMLElement>('[data-part="trigger"]')!
    expect(wrapper.getAttribute('tabindex')).toBe('0')
    expect(wrapper.getAttribute('aria-describedby')).toBe('tip1')
    wrapper.focus()
    await flush()
    expect(tip(host).hidden).toBe(false)
  })

  it('two tooltips have distinct aria-describedby', async () => {
    const host = await mount(tooltip(1) + tooltip(2))
    expect(host.querySelector('#t1')!.getAttribute('aria-describedby')).toBe('tip1')
    expect(host.querySelector('#t2')!.getAttribute('aria-describedby')).toBe('tip2')
  })

  it('a tooltip with no text never opens', async () => {
    const host = await mount(tooltip().replace('Copy the link', ''))
    host.querySelector<HTMLElement>('#t1')!.focus()
    await flush()
    expect(tip(host).hidden).toBe(true)
  })
})

describe('ispaPopover', () => {
  it('a click toggles it, a button inside can close it by clicking the trigger state, Escape returns the focus', async () => {
    const host = await mount(popover())
    const trigger = host.querySelector<HTMLElement>('#t1')!
    expect(trigger.getAttribute('aria-controls')).toBe('pop1')
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
    expect(trigger.hasAttribute('aria-describedby')).toBe(false)
    trigger.click()
    await flush()
    expect(pop(host).hidden).toBe(false)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    // A press inside does not close it.
    pointerdown(host.querySelector('#inside1')!)
    await flush()
    expect(pop(host).hidden).toBe(false)
    host.querySelector<HTMLElement>('#inside1')!.focus()
    press(document.activeElement!, 'Escape')
    await flush()
    expect(pop(host).hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
  })

  it('a press outside closes it', async () => {
    const host = await mount(popover())
    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    pointerdown(document.body)
    await flush()
    expect(pop(host).hidden).toBe(true)
  })

  it('a press outside does not close a tooltip or hover popover that a page holds open with its model', async () => {
    const host = await mount(tooltip())
    const root = host.querySelector<HTMLElement>('[data-root]')! as HTMLElement & { _x_dataStack: Array<{ open: boolean }> }
    root._x_dataStack[0]!.open = true
    await flush()
    expect(tip(host).hidden).toBe(false)
    pointerdown(document.body)
    await flush()
    expect(tip(host).hidden).toBe(false)
  })

  it('a hover popover opens after the delay and may be crossed into', async () => {
    const host = await mount(popover(1, ['hover']))
    const trigger = host.querySelector<HTMLElement>('#t1')!
    trigger.dispatchEvent(new MouseEvent('mouseenter'))
    await wait()
    expect(pop(host).hidden).toBe(false)
    trigger.dispatchEvent(new MouseEvent('mouseleave'))
    pop(host).dispatchEvent(new MouseEvent('mouseenter'))
    await wait()
    expect(pop(host).hidden).toBe(false)
    pop(host).dispatchEvent(new MouseEvent('mouseleave'))
    await wait()
    expect(pop(host).hidden).toBe(true)
  })

  it('a focus popover opens with the focus and closes when it leaves', async () => {
    const host = await mount(popover(1, ['focus']))
    const trigger = host.querySelector<HTMLElement>('#t1')!
    trigger.focus()
    await flush()
    expect(pop(host).hidden).toBe(false)
    trigger.blur()
    await wait()
    expect(pop(host).hidden).toBe(true)
  })

  it('two popovers have distinct aria-controls, and Escape closes only the topmost', async () => {
    const host = await mount(popover(1) + popover(2))
    expect(host.querySelector('#t1')!.getAttribute('aria-controls')).not.toBe(host.querySelector('#t2')!.getAttribute('aria-controls'))
    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    host.querySelector<HTMLElement>('#t2')!.click()
    await flush()
    press(document.body, 'Escape')
    await flush()
    expect(pop(host, 2).hidden).toBe(true)
    expect(pop(host, 1).hidden).toBe(false)
  })

  it('reports its state in an open-change event', async () => {
    const host = await mount(popover())
    const seen: unknown[] = []
    host.querySelector('[data-root]')!.addEventListener('open-change', (e) => seen.push((e as CustomEvent).detail))
    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    host.querySelector<HTMLElement>('#t1')!.click()
    await flush()
    expect(seen).toEqual([true, false])
  })

  it('with trigger focus, Tab out of the panel closes it; Escape leaves the focus in another field', async () => {
    const host = await mount(`${popover(1, ['focus'])}<input id="other">`)
    const other = host.querySelector<HTMLElement>('#other')!
    host.querySelector<HTMLElement>('#t1')!.focus()
    await flush()
    host.querySelector<HTMLElement>('#inside1')!.focus()
    await wait()
    expect(pop(host).hidden).toBe(false)
    other.focus()
    await wait()
    expect(pop(host).hidden).toBe(true)
    document.body.innerHTML = ''
    const second = await mount(`${popover(1, ['hover'])}<input id="other">`)
    second.querySelector('#t1')!.dispatchEvent(new MouseEvent('mouseenter'))
    await wait()
    const field = second.querySelector<HTMLElement>('#other')!
    field.focus()
    press(field, 'Escape')
    await flush()
    expect(pop(second).hidden).toBe(true)
    expect(document.activeElement).toBe(field)
  })
})
