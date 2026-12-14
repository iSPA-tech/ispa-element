import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaTabs } from '../src/tabs.ts'
import { flush, mount } from './alpine.ts'

// The coordinator registers `ispaTabs` in `src/index.ts`; the test registers it itself.
Alpine.data('ispaTabs', ispaTabs)

afterEach(() => {
  document.body.innerHTML = ''
})

// The markup the Blade view renders: links in the tab order, the other panels hidden, "Billing" disabled.
const markup = (active = 'profile') => {
  const keys = ['profile', 'billing', 'security', 'team']
  const tab = (key: string, label: string, disabled = false) =>
    `<a role="tab" id="t-${key}" aria-selected="${key === active}" aria-controls="p-${key}" ${disabled ? 'aria-disabled="true"' : `href="#p-${key}"`} data-key="${key}" data-part="tab">${label}</a>`
  const panel = (key: string) =>
    `<div role="tabpanel" id="p-${key}" aria-labelledby="t-${key}" tabindex="${key === active ? 0 : -1}" ${key === active ? '' : 'hidden'} data-part="panel">${key} body</div>`
  return `
    <div x-data="ispaTabs({ value: '${active}', keys: ${JSON.stringify(keys).replace(/"/g, "'")} })">
      <div role="tablist" aria-label="Account" data-part="tablist">
        ${tab('profile', 'Profile')}${tab('billing', 'Billing', true)}${tab('security', 'Security')}${tab('team', 'Team')}
      </div>
      ${keys.map(panel).join('')}
    </div>`
}

const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
const tabs = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]'))
const selected = (root: Element) => tabs(root).map((t) => t.getAttribute('aria-selected'))
const shown = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>('[role="tabpanel"]')).map((p) => !p.hidden)

describe('ispaTabs', () => {
  it('makes the bar one tab stop on the chosen tab', async () => {
    const host = await mount(markup('security'))
    const root = host.firstElementChild as HTMLElement
    expect(tabs(root).map((t) => t.getAttribute('tabindex'))).toEqual(['-1', '-1', '0', '-1'])
  })

  it('tabs move with arrows, Home and End', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    const [profile, billing, security, team] = tabs(root)
    profile!.focus()

    // The arrow moves the focus and skips the disabled tab; the choice stays.
    press(profile!, 'ArrowRight')
    await flush()
    expect(document.activeElement).toBe(security)
    expect(selected(root)).toEqual(['true', 'false', 'false', 'false'])
    expect(shown(root)).toEqual([true, false, false, false])
    // The tab that holds the focus is the tab stop while the focus is in the bar.
    expect(security!.getAttribute('tabindex')).toBe('0')
    expect(profile!.getAttribute('tabindex')).toBe('-1')

    press(security!, 'End')
    await flush()
    expect(document.activeElement).toBe(team)
    // ArrowRight wraps from the last tab to the first; ArrowLeft wraps back.
    press(team!, 'ArrowRight')
    await flush()
    expect(document.activeElement).toBe(profile)
    press(profile!, 'ArrowLeft')
    await flush()
    expect(document.activeElement).toBe(team)
    // ArrowDown and ArrowUp work like Right and Left; Home goes to the first enabled tab.
    press(team!, 'Home')
    await flush()
    expect(document.activeElement).toBe(profile)
    press(profile!, 'ArrowUp')
    await flush()
    expect(document.activeElement).toBe(team)
    press(team!, 'ArrowDown')
    await flush()
    expect(document.activeElement).toBe(profile)
    // Back past the disabled tab.
    press(profile!, 'End')
    press(team!, 'ArrowLeft')
    await flush()
    expect(document.activeElement).toBe(security)
    expect(billing!.getAttribute('aria-selected')).toBe('false')
    expect(selected(root)).toEqual(['true', 'false', 'false', 'false'])

    // Enter chooses the focused tab; Space does too, and does not scroll.
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))
    press(security!, 'Enter')
    await flush()
    expect(selected(root)).toEqual(['false', 'false', 'true', 'false'])
    expect(shown(root)).toEqual([false, false, true, false])
    expect(changes).toEqual(['security'])
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    team!.dispatchEvent(space)
    await flush()
    expect(space.defaultPrevented).toBe(true)
    expect(selected(root)).toEqual(['false', 'false', 'false', 'true'])
    expect(changes).toEqual(['security', 'team'])
    // Choosing the chosen tab again says nothing.
    press(team!, 'Enter')
    await flush()
    expect(changes).toEqual(['security', 'team'])
    // After the focus leaves the bar, the chosen tab is the tab stop again.
    team!.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }))
    await flush()
    expect(tabs(root).map((t) => t.getAttribute('tabindex'))).toEqual(['-1', '-1', '-1', '0'])
  })

  it('a click chooses the tab without following its link, and a disabled tab does nothing', async () => {
    const host = await mount(markup())
    const root = host.firstElementChild as HTMLElement
    const [, billing, security] = tabs(root)
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))

    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    security!.dispatchEvent(click)
    await flush()
    expect(click.defaultPrevented).toBe(true)
    expect(selected(root)).toEqual(['false', 'false', 'true', 'false'])
    expect(shown(root)).toEqual([false, false, true, false])
    expect(root.querySelectorAll('[role="tabpanel"]')[2]!.getAttribute('tabindex')).toBe('0')
    expect(changes).toEqual(['security'])

    billing!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    await flush()
    expect(selected(root)).toEqual(['false', 'false', 'true', 'false'])
    expect(changes).toEqual(['security'])
  })

  it('follows a value bound with x-model', async () => {
    const host = await mount(`<div x-data="{ tab: 'profile' }">${markup().replace('<div x-data', '<div x-modelable="value" x-model="tab" x-data')}<button id="go" @click="tab = 'team'">go</button><span id="now" x-text="tab"></span></div>`)
    const root = host.firstElementChild!.firstElementChild as HTMLElement
    host.querySelector<HTMLElement>('#go')!.click()
    await flush()
    expect(selected(root)).toEqual(['false', 'false', 'false', 'true'])
    expect(shown(root)).toEqual([false, false, false, true])
    tabs(root)[2]!.click()
    await flush()
    expect(host.querySelector('#now')!.textContent).toBe('security')
  })
})
