import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'
import type { IspaTooltip } from '../src/tooltip.ts'

// Measuring is slow in jsdom and gives zeros. The real place is checked in the browser, by the gate.
const { anchorTo, unplace } = vi.hoisted(() => ({ anchorTo: vi.fn(), unplace: vi.fn() }))
vi.mock('@ispa-tech/element-core', async (original) => ({ ...(await original<typeof import('@ispa-tech/element-core')>()), anchorTo }))

const isOpen = (el: Element) => el.matches(':popover-open')
const escape = () => {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
  document.body.dispatchEvent(event)
  return event
}
beforeEach(() => {
  vi.useFakeTimers()
  anchorTo.mockReset().mockReturnValue(unplace)
  unplace.mockReset()
})
afterEach(() => {
  document.body.innerHTML = ''
  vi.useRealTimers()
})

describe('<ispa-popover>', () => {
  const make = (trigger = '') => {
    document.body.innerHTML = `<ispa-popover ${trigger}><button type="button">Open</button><div class="ispa-popover" popover>Panel</div></ispa-popover><input id="other">`
    const el = document.querySelector('ispa-popover')!
    return { el, button: el.querySelector('button')!, panel: el.querySelector<HTMLElement>('[popover]')! }
  }
  const pointer = (type: string, kind = 'mouse') => Object.assign(new MouseEvent(type), { pointerType: kind })

  it('places the panel beside the trigger while it is open', () => {
    const { button, panel } = make()
    panel.showPopover()
    expect(anchorTo).toHaveBeenCalledExactlyOnceWith(button, panel, { placement: 'bottom-start', offset: 8 })
    expect(unplace).not.toHaveBeenCalled()
    panel.hidePopover()
    expect(unplace).toHaveBeenCalledOnce()
    document.querySelector('ispa-popover')!.setAttribute('placement', 'top')
    panel.showPopover()
    expect(anchorTo).toHaveBeenLastCalledWith(button, panel, { placement: 'top', offset: 8 })
  })

  it('opens on hover after a moment, stays while the pointer is on the panel, and ignores a finger', () => {
    const { el, panel } = make('trigger="hover"')
    el.dispatchEvent(pointer('pointerenter', 'touch'))
    vi.advanceTimersByTime(500)
    expect(isOpen(panel)).toBe(false)
    el.dispatchEvent(pointer('pointerenter'))
    expect(isOpen(panel)).toBe(false)
    vi.advanceTimersByTime(100)
    expect(isOpen(panel)).toBe(true)
    el.dispatchEvent(pointer('pointerleave'))
    el.dispatchEvent(pointer('pointerenter'))
    vi.advanceTimersByTime(500)
    expect(isOpen(panel)).toBe(true)
    el.dispatchEvent(pointer('pointerleave'))
    vi.advanceTimersByTime(100)
    expect(isOpen(panel)).toBe(false)
  })

  it('opens on focus, and the press that gave the focus does not close it', () => {
    const { button, panel } = make('trigger="focus"')
    button.focus()
    expect(isOpen(panel)).toBe(true)
    // An `auto` panel closes on any press outside.
    expect(panel.popover).toBe('manual')
    document.getElementById('other')!.focus()
    expect(isOpen(panel)).toBe(false)
  })

  it('closes a hover or focus panel with Escape, and uses the key up', () => {
    const { button, panel } = make('trigger="focus"')
    button.focus()
    expect(escape().defaultPrevented).toBe(true)
    expect(isOpen(panel)).toBe(false)
    expect(escape().defaultPrevented).toBe(false)
  })

  it('does not open by itself without a trigger', () => {
    const { el, button, panel } = make()
    el.dispatchEvent(pointer('pointerenter'))
    button.focus()
    vi.advanceTimersByTime(500)
    expect(isOpen(panel)).toBe(false)
  })
})

describe('<ispa-tooltip>', () => {
  const tip = () => document.querySelector('[role="tooltip"]')
  const make = (inner = '<button type="button">Copy</button>', attrs = 'text="Copy the link"') => {
    document.body.innerHTML = `<ispa-tooltip ${attrs}>${inner}</ispa-tooltip>`
    return document.querySelector<IspaTooltip>('ispa-tooltip')!
  }

  it('shows on focus at once and describes the control, next to a description it has', () => {
    const el = make('<button type="button" aria-describedby="more">Copy</button>')
    const button = el.querySelector('button')!
    button.focus()
    expect(tip()!.textContent).toBe('Copy the link')
    expect(button.getAttribute('aria-describedby')).toBe(`more ${tip()!.id}`)
    button.blur()
    vi.advanceTimersByTime(100)
    expect(tip()).toBeNull()
    expect(button.getAttribute('aria-describedby')).toBe('more')
  })

  it('shows on hover after the delay, and not when the pointer only passes', () => {
    const el = make(undefined, 'text="Copy the link" delay="300"')
    el.dispatchEvent(new MouseEvent('mouseenter'))
    vi.advanceTimersByTime(200)
    el.dispatchEvent(new MouseEvent('mouseleave'))
    vi.advanceTimersByTime(500)
    expect(tip()).toBeNull()
    el.dispatchEvent(new MouseEvent('mouseenter'))
    vi.advanceTimersByTime(300)
    expect(tip()).not.toBeNull()
  })

  it('shows text as text', () => {
    make(undefined, 'text="&lt;img src=x&gt;"').show()
    expect(tip()!.textContent).toBe('<img src=x>')
    expect(tip()!.children).toHaveLength(0)
  })

  it('uses the hint of the page, and leaves it there', () => {
    const el = make('<button type="button">Seats</button><div class="ispa-tooltip" role="tooltip" popover="manual"><strong>3</strong> of 10</div>', '')
    const own = tip()!
    el.show()
    expect(isOpen(own)).toBe(true)
    expect(el.querySelector('button')!.getAttribute('aria-describedby')).toBe(own.id)
    el.hide()
    expect(isOpen(own)).toBe(false)
    expect(own.isConnected).toBe(true)
  })

  it('closes with Escape, and uses the key up', () => {
    make().show()
    expect(escape().defaultPrevented).toBe(true)
    expect(tip()).toBeNull()
    expect(escape().defaultPrevented).toBe(false)
  })

  it('stands in for a disabled control, until it is enabled', async () => {
    vi.useRealTimers()
    const el = make('<button type="button" disabled>Delete</button>')
    const button = el.querySelector('button')!
    expect(el.tabIndex).toBe(0)
    expect(el.classList).toContain('ispa-tooltip__stand')
    el.focus()
    expect(tip()!.textContent).toBe('Copy the link')
    expect(el.getAttribute('aria-describedby')).toBe(tip()!.id)
    expect(anchorTo.mock.lastCall![0]).toBe(el)
    button.disabled = false
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(el.hasAttribute('tabindex')).toBe(false)
    expect(el.classList).not.toContain('ispa-tooltip__stand')
    expect(button.style.pointerEvents).toBe('')
  })

  it('shows nothing without a text, and leaves nothing behind when it goes away', () => {
    make(undefined, '').show()
    expect(tip()).toBeNull()
    const el = make()
    el.show()
    el.remove()
    expect(tip()).toBeNull()
    expect(escape().defaultPrevented).toBe(false)
  })
})
