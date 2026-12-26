import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { loadContract } from '@ispa-tech/element-contracts'
import { IEmpty, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountEmpty = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}, t?: (key: string, fallback: string) => string) =>
  mount(IEmpty, { props, slots, global: { plugins: [[IspaElement, t ? { t } : {}]], stubs: { IIcon: true } } })

describe('IEmpty', () => {
  it('empty uses t fallback', () => {
    // No title: the English fallback recorded in the contract.
    const w = mountEmpty()
    expect(w.get('[data-part="title"]').text()).toBe('Nothing here yet')
    expect(w.get('[data-part="title"]').text()).toBe(loadContract('empty').strings['ispa.empty.title'])
    // The application's translation, asked with the key and the fallback.
    const calls: string[][] = []
    const translated = mountEmpty({}, {}, (key, fallback) => {
      calls.push([key, fallback])
      return 'Chưa có gì ở đây'
    })
    expect(translated.get('[data-part="title"]').text()).toBe('Chưa có gì ở đây')
    expect(calls).toContainEqual(['ispa.empty.title', 'Nothing here yet'])
    // A title prop wins over t.
    expect(mountEmpty({ title: 'No posts yet' }, {}, () => 'from t').get('[data-part="title"]').text()).toBe('No posts yet')
  })

  it('empty renders action slot', () => {
    const w = mountEmpty({ title: 'No posts yet' }, { action: '<button type="button">Add a post</button>' })
    expect(w.get('[data-part="action"] button').text()).toBe('Add a post')
    // Without the slot there is no empty wrapper taking up space.
    expect(mountEmpty().find('[data-part="action"]').exists()).toBe(false)
  })

  it('shows the description only when there is one', () => {
    expect(mountEmpty({ description: 'Posts you write appear here.' }).get('[data-part="description"]').text()).toBe('Posts you write appear here.')
    expect(mountEmpty().find('[data-part="description"]').exists()).toBe(false)
  })

  it('passes the icon name on, decorative, with inbox-outline as the default', () => {
    const icon = mountEmpty().getComponent({ name: 'IIcon' })
    expect(icon.attributes('icon')).toBe('inbox-outline')
    expect(icon.attributes('aria-hidden')).toBe('true')
    expect(mountEmpty({ icon: 'magnify' }).getComponent({ name: 'IIcon' }).attributes('icon')).toBe('magnify')
  })

  it('is centred and lets caller classes through', () => {
    const w = mount(IEmpty, { attrs: { class: 'my-6' }, global: { stubs: { IIcon: true } } })
    expect(w.classes()).toEqual(expect.arrayContaining(['i-empty', 'text-center', 'my-6']))
    expect(w.get('[data-part="title"]').element.tagName).toBe('P')
  })

  it('empty matches its contract', () => {
    expectContract(IEmpty, 'empty')
  })

  it('keeps the old admin footprint: 100px image area, 8px gap, 22px title, no vertical padding', () => {
    const w = mountEmpty({ title: 'No posts yet' })
    expect(w.classes()).toEqual(expect.arrayContaining(['mx-2']))
    expect(w.classes()).not.toContain('py-8')
    expect(w.classes()).not.toContain('gap-2')
    const image = w.get('[data-part="image"]')
    expect(image.classes()).toEqual(expect.arrayContaining(['h-[100px]', 'mb-2']))
    expect(w.get('[data-part="title"]').classes()).toContain('leading-[22px]')
  })
})

describe('IEmpty default icon', () => {
  it('draws the built-in inbox when the application registers no icons', () => {
    const w = mount(IEmpty)
    expect(w.get('svg path').attributes('d')).toMatch(/^M19 3H5/)
  })

  it('uses the icon the application registered under the default name', () => {
    const w = mount(IEmpty, { global: { plugins: [[IspaElement, { icons: { 'inbox-outline': 'M0 0h24v24H0z' } }]] } })
    expect(w.get('svg path').attributes('d')).toBe('M0 0h24v24H0z')
  })

  it('leaves every other name to the registry', () => {
    const w = mount(IEmpty, { props: { icon: 'magnify' }, global: { plugins: [[IspaElement, { icons: { magnify: 'M1 1h2v2H1z' } }]] } })
    expect(w.get('svg path').attributes('d')).toBe('M1 1h2v2H1z')
  })
})
