import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { ILanguageSwitch, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const items = [
  { code: 'vi', label: 'Tiếng Việt', href: '/vi/gioi-thieu', current: true },
  { code: 'en', label: 'English', href: '/en/about' },
  { code: 'fr', label: 'Français', href: '/fr/a-propos' },
]
const mounted: Array<{ unmount: () => void }> = []
const mountSwitch = (props: Record<string, unknown> = {}) => {
  const w = mount(ILanguageSwitch, { props: { items, ...props }, attachTo: document.body, global: { plugins: [IspaElement] } })
  mounted.push(w)
  return w
}
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  document.body.innerHTML = ''
})
const menuItems = () => [...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')]
const press = async (el: Element, key: string) => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  await flushPromises()
}

describe('ILanguageSwitch: list', () => {
  it('is a labelled navigation with one link for each language but the current one', () => {
    const w = mountSwitch()
    expect(w.element.tagName).toBe('NAV')
    expect(w.attributes('aria-label')).toBe('Language')
    expect(w.findAll('li')).toHaveLength(3)
    expect(w.findAll('a').map((a) => a.attributes('href'))).toEqual(['/en/about', '/fr/a-propos'])
  })

  it('each link carries hreflang and lang set to its code and shows the language in its own name', () => {
    const w = mountSwitch()
    const [en, fr] = w.findAll('a')
    expect(en!.attributes('hreflang')).toBe('en')
    expect(en!.attributes('lang')).toBe('en')
    expect(fr!.text()).toBe('Français')
    expect(w.text()).not.toMatch(/flag/i)
  })

  it('the current language is a bold span with aria-current, not a link', () => {
    const w = mountSwitch()
    const current = w.get('[aria-current="true"]')
    expect(current.element.tagName).toBe('SPAN')
    expect(current.text()).toBe('Tiếng Việt')
    expect(current.classes()).toContain('font-bold')
    expect(w.findAll('a').some((a) => a.text() === 'Tiếng Việt')).toBe(false)
    expect(w.findAll('[aria-current]')).toHaveLength(1)
  })

  it('label names the navigation', () => {
    expect(mountSwitch({ label: 'Ngôn ngữ' }).attributes('aria-label')).toBe('Ngôn ngữ')
  })

  it('wraps on a narrow screen and separates the languages with a divider', () => {
    const w = mountSwitch()
    expect(w.get('ul').classes()).toContain('flex-wrap')
    expect(w.findAll('li')[1]!.classes().join(' ')).toContain('not-first:before:w-px')
  })

  it('no items, and no current item, render without throwing', () => {
    expect(mountSwitch({ items: [] }).findAll('li')).toHaveLength(0)
    const none = mountSwitch({ items: items.map(({ current: _c, ...rest }) => rest) })
    expect(none.findAll('a')).toHaveLength(3)
    expect(none.find('[aria-current]').exists()).toBe(false)
  })
})

describe('ILanguageSwitch: menu', () => {
  it('shows one button with the code of the current language and a name that says the language', () => {
    const w = mountSwitch({ look: 'menu' })
    const button = w.get('button')
    expect(button.text()).toBe('VI')
    expect(button.attributes('aria-label')).toBe('VI, Language: Tiếng Việt')
    expect(button.attributes('aria-haspopup')).toBe('menu')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(menuItems()).toHaveLength(0)
  })

  it('opens a dropdown panel with the links, the current one a span', async () => {
    const w = mountSwitch({ look: 'menu' })
    await w.get('button').trigger('click')
    await flushPromises()
    expect(w.get('button').attributes('aria-expanded')).toBe('true')
    expect(menuItems().map((el) => el.textContent)).toEqual(['Tiếng Việt', 'English', 'Français'])
    expect(menuItems().map((el) => el.tagName)).toEqual(['SPAN', 'A', 'A'])
    expect(menuItems()[0]!.getAttribute('aria-current')).toBe('true')
    expect(menuItems()[1]!.getAttribute('hreflang')).toBe('en')
    expect(menuItems()[1]!.getAttribute('href')).toBe('/en/about')
    expect(document.body.querySelector('.i-dropdown')).not.toBeNull()
  })

  it('arrow keys, Home and End move between the items and wrap; Escape closes and returns the focus to the button', async () => {
    const w = mountSwitch({ look: 'menu' })
    await w.get('button').trigger('click')
    await flushPromises()
    const list = menuItems()
    list[0]!.focus()
    await press(list[0]!, 'ArrowDown')
    expect(document.activeElement).toBe(list[1])
    await press(list[1]!, 'End')
    expect(document.activeElement).toBe(list[2])
    await press(list[2]!, 'ArrowDown')
    expect(document.activeElement).toBe(list[0])
    await press(list[0]!, 'ArrowUp')
    expect(document.activeElement).toBe(list[2])
    await press(list[2]!, 'Escape')
    expect(document.body.querySelector('.i-dropdown')).toBeNull()
    expect(document.activeElement).toBe(w.get('button').element)
  })

  it('opens from the keyboard with the focus on the first item', async () => {
    const w = mountSwitch({ look: 'menu' })
    ;(w.get('button').element as HTMLElement).focus()
    await press(w.get('button').element, 'ArrowDown')
    expect(document.activeElement).toBe(menuItems()[0])
  })

  it('without a current language the button is named by the label alone', () => {
    const w = mountSwitch({ look: 'menu', items: items.map(({ current: _c, ...rest }) => rest) })
    expect(w.get('button').attributes('aria-label')).toBe('Language')
    expect(w.get('button').text()).toBe('')
  })

  it('matches its contract', () => {
    expectContract(ILanguageSwitch, 'language-switch')
  })
})
