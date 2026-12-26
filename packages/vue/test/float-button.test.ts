import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { IFloatButton, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mounted: Array<{ unmount: () => void }> = []
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  document.documentElement.removeAttribute('style')
})

const items = [
  { label: 'Call us', href: 'tel:+84900000000', icon: 'check', tone: 'primary' as const },
  { label: 'Chat', icon: 'arrow-up' },
  { label: 'Email', href: 'mailto:hi@example.com', path: 'M4 4h16v16H4z', tone: 'success' as const },
]
const mountIt = (props: Record<string, unknown> = {}) => {
  const w = mount(IFloatButton, { props: { items, ...props }, global: { plugins: [IspaElement] }, attachTo: document.body })
  mounted.push(w)
  return w
}
const entries = (w: ReturnType<typeof mountIt>) => w.findAll('[data-part="item"]')

describe('IFloatButton', () => {
  it('drops an address that runs code, also with a tab in it', () => {
    const w = mount(IFloatButton, { props: { items: [{ label: 'A', href: 'java\tscript:alert(1)' }, { label: 'B', href: 'tel:1' }] }, global: { plugins: [IspaElement] } })
    expect(w.findAll('a').map((a) => a.attributes('href'))).toEqual(['tel:1'])
    w.unmount()
  })
  it('shows a round named button for each item: a link with an href, a button without', () => {
    const w = mountIt()
    const [call, chat, mail] = entries(w)
    expect(call!.element.tagName).toBe('A')
    expect(call!.attributes('href')).toBe('tel:+84900000000')
    expect(chat!.element.tagName).toBe('BUTTON')
    expect(chat!.attributes('type')).toBe('button')
    expect(mail!.attributes('href')).toBe('mailto:hi@example.com')
    expect(entries(w).map((e) => e.attributes('aria-label'))).toEqual(['Call us', 'Chat', 'Email'])
    expect(entries(w).map((e) => e.attributes('title'))).toEqual(['Call us', 'Chat', 'Email'])
    for (const e of entries(w)) expect(e.classes()).toContain('size-12')
    expect(w.find('[data-part="trigger"]').exists()).toBe(false)
    expect(w.get('[data-part="list"]').attributes('inert')).toBeUndefined()
  })

  it('is fixed in the bottom corner above the safe area, on the end side or the start side', () => {
    const w = mountIt()
    expect(w.classes()).toEqual(expect.arrayContaining(['fixed', 'bottom-[calc(1rem+env(safe-area-inset-bottom)+var(--ispa-banner-bottom,0px)+var(--ispa-action-bar-offset,0px)+var(--ispa-network-offset,0px))]', 'end-4']))
    expect(mountIt({ position: 'start' }).classes()).toContain('start-4')
  })

  it('draws the icon by name or by path', () => {
    const w = mountIt()
    expect(entries(w)[2]!.get('path').attributes('d')).toBe('M4 4h16v16H4z')
  })

  it('a button item fires select with its index and the item; a link does not', async () => {
    const w = mountIt()
    await entries(w)[1]!.trigger('click')
    await entries(w)[0]!.trigger('click')
    expect(w.emitted('select')).toEqual([[1, items[1]]])
  })

  it('drops a link that would run a script and makes it a button', () => {
    const w = mountIt({ items: [{ label: 'Bad', href: 'javascript:alert(1)', icon: 'check' }] })
    expect(entries(w)[0]!.element.tagName).toBe('BUTTON')
    expect(entries(w)[0]!.attributes('href')).toBeUndefined()
  })

  it('ignores items that are not objects', () => {
    expect(entries(mountIt({ items: [1, null, 'x', { label: 'Ok', href: '/a' }] }))).toHaveLength(1)
  })

  it('a group has one main button with aria-expanded and aria-controls; closed, the list is inert', async () => {
    const w = mountIt({ group: true })
    const main = w.get('[data-part="trigger"]')
    expect(main.attributes('aria-label')).toBe('Contact')
    expect(main.attributes('aria-expanded')).toBe('false')
    expect(main.attributes('aria-controls')).toBe(w.get('[data-part="list"]').attributes('id'))
    expect(w.get('[data-part="list"]').attributes('inert')).toBeDefined()
    expect(w.attributes('data-state')).toBe('closed')
    await main.trigger('click')
    expect(main.attributes('aria-expanded')).toBe('true')
    expect(main.attributes('aria-label')).toBe('Close')
    expect(w.get('[data-part="list"]').attributes('inert')).toBeUndefined()
    expect(w.attributes('data-state')).toBe('open')
    expect(w.get('li').attributes('style')).toContain('--i: 0')
  })

  it('uses the label the page gives for the main button', () => {
    expect(mountIt({ group: true, label: 'Liên hệ' }).get('[data-part="trigger"]').attributes('aria-label')).toBe('Liên hệ')
  })

  it('Escape closes the group and returns the focus to the main button', async () => {
    const w = mountIt({ group: true })
    await w.get('[data-part="trigger"]').trigger('click')
    ;(entries(w)[1]!.element as HTMLElement).focus()
    await entries(w)[1]!.trigger('keydown', { key: 'Escape' })
    expect(w.attributes('data-state')).toBe('closed')
    expect(document.activeElement).toBe(w.get('[data-part="trigger"]').element)
  })

  it('a press outside and the choice of a button close the group', async () => {
    const w = mountIt({ group: true })
    await w.get('[data-part="trigger"]').trigger('click')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(w.attributes('data-state')).toBe('closed')
    await w.get('[data-part="trigger"]').trigger('click')
    await entries(w)[1]!.trigger('click')
    expect(w.attributes('data-state')).toBe('closed')
    expect(w.emitted('select')).toHaveLength(1)
  })

  it('sets the offset variable for back-to-top on its own side and removes it when it goes', () => {
    const w = mountIt()
    expect(document.documentElement.style.getPropertyValue('--ispa-float-offset-end')).toMatch(/^calc\(env\(safe-area-inset-bottom\) \+ \d+px\)$/)
    expect(document.documentElement.style.getPropertyValue('--ispa-float-offset-start')).toBe('')
    w.unmount()
    mounted.pop()
    expect(document.documentElement.style.getPropertyValue('--ispa-float-offset-end')).toBe('')
  })

  it('matches its contract', () => {
    expectContract(IFloatButton, 'float-button')
  })

  it('an opened group shows the name of each button beside it', () => {
    const w = mountIt({ group: true })
    expect(w.findAll('[data-part="label"]').map((l) => l.text())).toEqual(w.findAll('[data-part="item"]').map((b) => b.attributes('aria-label')))
  })
})
