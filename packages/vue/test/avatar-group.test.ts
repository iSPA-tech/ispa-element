import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { IAvatarGroup, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const people = [
  { name: 'Linh Tran', src: '/linh.jpg' },
  { name: 'Minh Vuong' },
  { name: 'An' },
  { name: 'Bao Nguyen Van' },
  { name: 'Chi Le' },
  { name: 'Dung Pham' },
]
const mountIt = (props: Record<string, unknown> = {}) => mount(IAvatarGroup, { props: { items: people, ...props }, global: { plugins: [IspaElement] } })

describe('IAvatarGroup', () => {
  it('is a named group with one avatar for each person up to max, and a +N chip for the rest', () => {
    const w = mountIt({ label: 'Assignees' })
    const root = w.get('[role="group"]')
    expect(root.attributes('aria-label')).toBe('Assignees')
    const avatars = w.findAll('.i-avatar')
    expect(avatars).toHaveLength(5)
    expect(w.get('[data-part="more"]').text()).toBe('+2')
  })

  it('takes whole characters as initials', () => {
    expect(mountIt({ items: [{ name: '😀 Linh' }] }).get('.i-avatar').text()).toBe('😀L')
  })

  it('names the group from the string when there is no label', () => {
    expect(mountIt().get('[role="group"]').attributes('aria-label')).toBe('Members')
  })

  it('draws a picture when there is a src and initials when there is none', () => {
    const w = mountIt()
    expect(w.findAll('.i-avatar')[0]!.get('img').attributes('src')).toBe('/linh.jpg')
    const second = w.findAll('.i-avatar')[1]!
    expect(second.find('img').exists()).toBe(false)
    expect(second.text()).toBe('MV')
    expect(w.findAll('.i-avatar')[2]!.text()).toBe('A')
  })

  it('names every avatar after the person', () => {
    const w = mountIt()
    expect(w.findAll('.i-avatar')[0]!.get('img').attributes('alt')).toBe('Linh Tran')
    expect(w.findAll('.i-avatar')[1]!.get('[role="img"]').attributes('aria-label')).toBe('Minh Vuong')
  })

  it('names the chip with the count and the hidden names and lists them in its title', () => {
    const chip = mountIt().get('[data-part="more"]')
    expect(chip.element.tagName).toBe('BUTTON')
    expect(chip.attributes('aria-label')).toBe('2 more: Chi Le, Dung Pham')
    expect(chip.attributes('title')).toBe('Chi Le, Dung Pham')
  })

  it('has no chip when everyone fits, and max 0 shows only the chip', () => {
    expect(mountIt({ max: 6 }).find('[data-part="more"]').exists()).toBe(false)
    const none = mountIt({ max: 0 })
    expect(none.findAll('.i-avatar')).toHaveLength(1)
    expect(none.get('[data-part="more"]').text()).toBe('+6')
  })

  it.each([['small', '-space-x-0.5'], ['large', '-space-x-1'], ['huge', '-space-x-1'], [72, '-space-x-[0.17em]'], ['72', '-space-x-[0.17em]']])('overlaps less where the letters have less room: %s', (size, overlap) => {
    const classes = mountIt({ size }).get('[role="group"]').classes()
    expect(classes.filter((name) => name.startsWith('-space-x'))).toEqual([overlap])
    expect(classes).toContain('**:data-[part=fallback]:text-[0.85em]')
  })

  it('overlaps the avatars and rings each one in the surface colour', () => {
    const classes = mountIt().get('[role="group"]').classes()
    expect(classes).toContain('-space-x-1')
    expect(classes).toContain('*:ring-2')
    expect(classes).toContain('*:ring-surface')
  })

  it('gives the avatars and the chip the chosen size', () => {
    const w = mountIt({ size: 'large' })
    w.findAll('.i-avatar').forEach((avatar) => expect(avatar.classes()).toContain('size-10'))
  })

  it('shows nothing but the group for no items, and skips entries that are not people', () => {
    expect(mountIt({ items: [] }).findAll('.i-avatar')).toHaveLength(0)
    expect(mountIt({ items: [null, 1, { name: 'Ok' }] }).findAll('.i-avatar')).toHaveLength(1)
  })

  it('matches its contract', () => {
    expectContract(IAvatarGroup, 'avatar-group')
  })
})

describe('IAvatarGroup chip', () => {
  it('opens a list of the other names on click', async () => {
    const w = mount(IAvatarGroup, { props: { items: [{ name: 'An' }, { name: 'Binh' }, { name: 'Chi' }], max: 1 }, attachTo: document.body, global: { plugins: [IspaElement] } })
    await w.get('[data-part="more"]').trigger('click')
    await new Promise((done) => setTimeout(done, 150))
    expect([...document.querySelectorAll('[data-part="more-list"] li')].map((li) => li.textContent)).toEqual(['Binh', 'Chi'])
    w.unmount()
  })
})
