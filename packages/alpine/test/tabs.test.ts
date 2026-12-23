import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ispaTabs } from '../src/tabs.ts'
import { flush, mount, reducedMotion } from './alpine.ts'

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
  it('drives its own panels when the page has the same ids already', async () => {
    const first = await mount(markup('profile'))
    const second = await mount(markup('profile'))
    tabs(second)[2]!.click()
    await flush()
    expect(shown(second)).toEqual([false, false, true, false])
    expect(shown(first)).toEqual([true, false, false, false])
  })

  it('compares keys as text and shows the first enabled tab for an unknown key', async () => {
    const number = await mount(markup('1').replaceAll("'profile'", "'0'").replace("value: '1'", 'value: 1').replaceAll("'security'", "'1'"))
    expect(selected(number)).toEqual(['false', 'false', 'true', 'false'])
    const unknown = await mount(markup('gone'))
    expect(shown(unknown)).toEqual([true, false, false, false])
  })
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

describe('ispaTabs expressive indicator', () => {
  // jsdom lays nothing out: each tab reports the offset and width written on it.
  const offsets = (() => {
    const left = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft')!
    const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')!
    return {
      stub() {
        Object.defineProperty(HTMLElement.prototype, 'offsetLeft', { configurable: true, get() { return Number((this as HTMLElement).dataset.x ?? 0) } })
        Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { return Number((this as HTMLElement).dataset.w ?? 0) } })
      },
      restore() {
        Object.defineProperty(HTMLElement.prototype, 'offsetLeft', left)
        Object.defineProperty(HTMLElement.prototype, 'offsetWidth', width)
      },
    }
  })()

  // The Blade markup of a line tabs bar: the indicator waits hidden in the bar.
  const sliding = (wrap: string) => {
    const x = { profile: [0, 50], billing: [82, 48], security: [162, 64], team: [258, 40] } as Record<string, [number, number]>
    return markup('profile')
      .replace(/data-key="(\w+)"/g, (all, key: string) => `${all} data-x="${x[key]![0]}" data-w="${x[key]![1]}"`)
      .replace('data-part="tablist">', 'data-part="tablist"><span data-part="indicator" aria-hidden="true" hidden></span>')
      .replace(/^/, `<div ${wrap}>`)
      .concat('</div>')
  }
  const bar = (host: Element) => host.querySelector<HTMLElement>('[role="tablist"]')!
  const indicator = (host: Element) => host.querySelector<HTMLElement>('[data-part="indicator"]')!

  afterEach(() => {
    offsets.restore()
    vi.unstubAllGlobals()
  })

  it('under data-motion="expressive" the indicator slides to the chosen tab and replaces its underline', async () => {
    offsets.stub()
    const host = await mount(sliding('data-motion="expressive"'))
    expect(bar(host).hasAttribute('data-sliding')).toBe(true)
    expect(indicator(host).hidden).toBe(false)
    expect(indicator(host).style.getPropertyValue('--x')).toBe('0px')
    // The real width of the tab, not a stretched 1px line, which is drawn wrong at 125% or 150% display scale.
    expect(indicator(host).style.getPropertyValue('--w')).toBe('50px')
    expect(indicator(host).style.getPropertyValue('--sx')).toBe('1')

    tabs(host)[2]!.click()
    await flush()
    expect(indicator(host).style.getPropertyValue('--x')).toBe('162px')
    expect(indicator(host).style.getPropertyValue('--w')).toBe('64px')
    expect(indicator(host).style.getPropertyValue('--sx')).toBe('1')
  })

  it('stays hidden without the switch and under reduced motion, so the tab keeps its own underline', async () => {
    offsets.stub()
    const off = await mount(sliding(''))
    expect(bar(off).hasAttribute('data-sliding')).toBe(false)
    expect(indicator(off).hidden).toBe(true)
    off.remove()

    reducedMotion()
    const reduced = await mount(sliding('data-motion="expressive"'))
    expect(bar(reduced).hasAttribute('data-sliding')).toBe(false)
    expect(indicator(reduced).hidden).toBe(true)
  })
})

describe('ispaTabs reveal', () => {
  const reveal = (el: Element) => el.dispatchEvent(new CustomEvent('ispa:reveal', { bubbles: true }))

  it('chooses the tab that holds the field that raised ispa:reveal', async () => {
    const host = await mount(markup('profile').replace('security body', '<input id="field">'))
    const root = host.firstElementChild as HTMLElement
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))
    reveal(root.querySelector('#field')!)
    await flush()
    expect(selected(root)).toEqual(['false', 'false', 'true', 'false'])
    expect(shown(root)).toEqual([false, false, true, false])
    expect(changes).toEqual(['security'])
  })

  it('leaves the tab alone when its panel is already chosen, and ignores a disabled tab', async () => {
    const host = await mount(markup('profile').replace('profile body', '<input id="here">').replace('billing body', '<input id="off">'))
    const root = host.firstElementChild as HTMLElement
    reveal(root.querySelector('#here')!)
    reveal(root.querySelector('#off')!)
    await flush()
    expect(selected(root)).toEqual(['true', 'false', 'false', 'false'])
  })
})
