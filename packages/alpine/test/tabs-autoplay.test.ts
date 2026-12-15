import Alpine from 'alpinejs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ispaTabs } from '../src/tabs.ts'
import { flush, mount, reducedMotion } from './alpine.ts'

Alpine.data('ispaTabs', ispaTabs)

// Only the interval is faked: Alpine's own settling (`flush`) still runs on real timers.
beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }))
afterEach(() => {
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

// The markup the Blade view renders with `autoplay`: the button and the timers are hidden until the script shows them.
const markup = (autoplay = true) => {
  const keys = ['profile', 'billing', 'security']
  const tab = (key: string, disabled = false) =>
    `<a role="tab" id="t-${key}" aria-selected="${key === 'profile'}" aria-controls="p-${key}" ${disabled ? 'aria-disabled="true"' : `href="#p-${key}"`} data-key="${key}" data-part="tab">${key}<span data-part="timer" hidden aria-hidden="true"></span></a>`
  const panel = (key: string) =>
    `<div role="tabpanel" id="p-${key}" aria-labelledby="t-${key}" ${key === 'profile' ? '' : 'hidden'} data-part="panel"><button type="button" id="in-${key}">${key} body</button></div>`
  return `
    <div x-data="ispaTabs({ value: 'profile', keys: ['profile','billing','security'], autoplay: ${autoplay}, interval: 1000 })">
      <div class="row">
        <div role="tablist" aria-label="Account" data-part="tablist">${tab('profile')}${tab('billing', true)}${tab('security')}</div>
        <button type="button" data-part="autoplay" hidden aria-label="Pause" aria-pressed="false" data-pause-label="Pause" data-play-label="Play"><svg><path data-icon="play" /><path data-icon="pause" /></svg></button>
      </div>
      ${keys.map(panel).join('')}
    </div>`
}
const advance = async (ms: number) => {
  vi.advanceTimersByTime(ms)
  await flush()
}
const selected = (root: Element) => Array.from(root.querySelectorAll('[role="tab"]')).findIndex((t) => t.getAttribute('aria-selected') === 'true')
const btn = (root: Element) => root.querySelector<HTMLButtonElement>('[data-part="autoplay"]')!
const timers = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>('[data-part="timer"]')).map((t) => !t.hidden)

describe('ispaTabs autoplay', () => {
  it('does nothing without the option', async () => {
    const host = await mount(markup(false))
    const root = host.firstElementChild as HTMLElement
    await advance(5000)
    expect(selected(root)).toBe(0)
    expect(btn(root).hidden).toBe(true)
    expect(timers(root)).toEqual([false, false, false])
  })

  it('shows the button and the timer of the chosen tab, then moves on at each interval and wraps, skipping disabled tabs', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    expect(btn(root).hidden).toBe(false)
    expect(btn(root).getAttribute('aria-pressed')).toBe('false')
    expect(timers(root)).toEqual([true, false, false])
    const changes: string[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))
    await advance(1000)
    expect(selected(root)).toBe(2)
    expect(timers(root)).toEqual([false, false, true])
    expect(changes).toEqual(['security'])
    await advance(1000)
    expect(selected(root)).toBe(0)
  })

  it('stops for good on a click on the tab bar and on a key press in it', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    root.querySelectorAll<HTMLElement>('[role="tab"]')[2]!.click()
    await flush()
    expect(selected(root)).toBe(2)
    await advance(10000)
    expect(selected(root)).toBe(2)
    expect(btn(root).getAttribute('aria-label')).toBe('Play')
    expect(btn(root).getAttribute('aria-pressed')).toBe('true')
    expect(timers(root)).toEqual([false, false, false])

    const second = await mount(markup())
    const other = second.firstElementChild as HTMLElement
    other.querySelector('[role="tablist"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await advance(10000)
    expect(selected(other)).toBe(0)
    expect(btn(other).getAttribute('aria-label')).toBe('Play')
  })

  it('the button pauses, resumes, and starts it again after a stop', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    btn(root).click()
    await advance(5000)
    expect(selected(root)).toBe(0)
    expect(btn(root).getAttribute('aria-label')).toBe('Play')
    btn(root).click()
    expect(btn(root).getAttribute('aria-label')).toBe('Pause')
    expect(btn(root).getAttribute('aria-pressed')).toBe('false')
    await advance(1000)
    expect(selected(root)).toBe(2)
    root.querySelectorAll<HTMLElement>('[role="tab"]')[0]!.click()
    await advance(5000)
    expect(selected(root)).toBe(0)
    btn(root).click()
    await advance(1000)
    expect(selected(root)).toBe(2)
  })

  it('waits while the pointer is over a panel or the focus is inside it, and counts a full interval again', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    const panel = root.querySelector<HTMLElement>('[role="tabpanel"]')!
    await advance(900)
    panel.dispatchEvent(new Event('pointerenter'))
    await advance(5000)
    expect(selected(root)).toBe(0)
    expect(btn(root).getAttribute('aria-label')).toBe('Pause')
    panel.dispatchEvent(new Event('pointerleave'))
    await advance(900)
    expect(selected(root)).toBe(0)
    await advance(200)
    expect(selected(root)).toBe(2)

  })

  it('waits while the focus is inside the panel', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    const inside = root.querySelector<HTMLElement>('#in-profile')!
    inside.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    await advance(5000)
    expect(selected(root)).toBe(0)
    inside.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }))
    await advance(1000)
    expect(selected(root)).toBe(2)
  })

  it('waits while the document is hidden', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await advance(5000)
    expect(selected(root)).toBe(0)
    expect(timers(root)).toEqual([false, false, false])
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
    await advance(1000)
    expect(selected(root)).toBe(2)
  })

  it('never starts under reduced motion and keeps the button and timers hidden', async () => {
    reducedMotion()
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    await advance(5000)
    expect(selected(root)).toBe(0)
    expect(btn(root).hidden).toBe(true)
    expect(timers(root)).toEqual([false, false, false])
  })

  it('stops its timer when it is removed', async () => {
    const host = await mount(markup())
    host.remove()
    await flush()
    expect(vi.getTimerCount()).toBe(0)
  })
})
