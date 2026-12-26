import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { IBadgeCount, IDivider, ISpin, IspaElement, ITag } from '../src/index.ts'
import { expectContract } from './contract.ts'

const L = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => (Math.max(L(a), L(b)) + 0.05) / (Math.min(L(a), L(b)) + 0.05)
const hex = (css: string) => {
  const m = css.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
  return m ? `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}` : css
}

describe('ITag', () => {
  it('tag matches its contract', () => expectContract(ITag, 'tag'))

  it('renders state and palette colours from literal classes, and unknown names as default', () => {
    const cls = (color?: string) => mount(ITag, { props: color ? { color } : {}, slots: { default: 'Label' } }).classes()
    expect(cls('success')).toEqual(expect.arrayContaining(['bg-success-soft', 'text-success-ink']))
    expect(cls('processing')).toContain('bg-info-soft')
    expect(cls('error')).toContain('bg-danger-soft')
    expect(cls('blue')).toEqual(expect.arrayContaining(['bg-blue-50', 'text-blue-700']))
    expect(cls('geekblue')).toContain('bg-indigo-50')
    expect(cls()).toEqual(expect.arrayContaining(['bg-surface-sunken', 'text-ink']))
    // No margin of its own: the container spaces tags with gap.
    expect(cls().join(' ')).not.toMatch(/\bm[es]?-\d/)
    expect(mount(ITag, { props: { bordered: false } }).classes()).toContain('border-transparent')
  })

  it('tag custom colour keeps contrast', () => {
    for (const color of ['#ffd700', '#1e3a8a', '#f5f5f5', '#dc2626', '#22c55e', '#7c3aed']) {
      const el = mount(ITag, { props: { color }, slots: { default: 'Label' } }).element as HTMLElement
      expect(hex(el.style.backgroundColor)).toBe(color)
      expect(contrast(hex(el.style.color), color), `text on ${color}`).toBeGreaterThanOrEqual(4.5)
    }
    // rgb() is read too; something that is not a colour value falls back to the default look.
    const rgb = mount(ITag, { props: { color: 'rgb(255, 215, 0)' } }).element as HTMLElement
    expect(contrast(hex(rgb.style.color), '#ffd700')).toBeGreaterThanOrEqual(4.5)
    const unknown = mount(ITag, { props: { color: 'not-a-colour' } })
    expect((unknown.element as HTMLElement).style.backgroundColor).toBe('')
    expect(unknown.classes()).toContain('bg-surface-sunken')
  })

  it('closes with its button, unless the close event is prevented', async () => {
    const w = mount(ITag, { props: { closable: true }, slots: { default: 'Draft', icon: '<i data-testid="icon" />' }, global: { plugins: [IspaElement] } })
    expect(w.find('[data-testid="icon"]').exists()).toBe(true)
    const close = w.get('button')
    expect(close.attributes('aria-label')).toBe('Close')
    await close.trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
    expect(w.find('.i-tag').exists()).toBe(false)

    const kept = mount(ITag, { props: { closable: true, onClose: (e: Event) => e.preventDefault() }, slots: { default: 'Kept' } })
    await kept.get('button').trigger('click')
    expect(kept.find('.i-tag').exists()).toBe(true)
  })
})

describe('IBadgeCount', () => {
  it('badge-count matches its contract', () => expectContract(IBadgeCount, 'badge-count'))

  it('shows the count on the corner, caps it, and hides zero unless asked', () => {
    const count = (props: Record<string, unknown>, slot = '<button>Inbox</button>') => mount(IBadgeCount, { props, slots: slot ? { default: slot } : {} })
    const twelve = count({ count: 12 })
    expect(twelve.get('[data-part="count"]').text()).toBe('12')
    expect(twelve.get('[data-part="count"]').classes()).toContain('absolute')
    expect(count({ count: 120 }).get('[data-part="count"]').text()).toBe('99+')
    expect(count({ count: 1200, overflowCount: 999 }).get('[data-part="count"]').text()).toBe('999+')
    expect(count({ count: 0 }).find('[data-part="count"]').exists()).toBe(false)
    expect(count({ count: 0, showZero: true }).get('[data-part="count"]').text()).toBe('0')
    // Alone, the count is inline.
    expect(count({ count: 3 }, '').get('[data-part="count"]').classes()).not.toContain('absolute')
  })

  it('shows a dot, a status with text, an offset and a number style', () => {
    expect(mount(IBadgeCount, { props: { dot: true }, slots: { default: '<i />' } }).get('[data-part="dot"]').classes()).toContain('absolute')
    const status = mount(IBadgeCount, { props: { status: 'success', text: 'Enabled' } })
    expect(status.get('[data-part="status"]').classes()).toContain('bg-success-mark')
    expect(status.get('[data-part="text"]').text()).toBe('Enabled')
    expect(mount(IBadgeCount, { props: { status: 'processing', text: 'Running' } }).get('[data-part="status"]').classes()).toContain('bg-info-mark')

    const styled = mount(IBadgeCount, { props: { count: 5, offset: [-4, 2], numberStyle: { backgroundColor: 'rgb(0, 128, 0)' } }, slots: { default: '<i />' } })
    const el = styled.get<HTMLElement>('[data-part="count"]').element
    expect(el.style.backgroundColor).toBe('rgb(0, 128, 0)')
    expect(el.style.marginRight).toBe('4px')
    expect(el.style.marginTop).toBe('2px')
  })
})

describe('ITag colours and focus', () => {
  it('takes an opaque hex or rgb colour only, and never more CSS', () => {
    const style = (color: string) => mount(ITag, { props: { color }, slots: { default: 'x' } }).attributes('style')
    expect(style('rgb(30, 58, 138)')).toContain('rgb(30, 58, 138)')
    for (const bad of ['rgb(0,0,0);position:fixed;inset:0', 'rgba(0,0,0,0.05)', 'tomato', 'constructor']) expect(style(bad)).toBeUndefined()
    expect(mount(ITag, { props: { color: 'constructor' } }).classes()).toContain('bg-surface-sunken')
  })

  it('moves the focus to the close button of the tag beside it', async () => {
    const w = mount({ components: { ITag }, template: '<p><ITag closable>a</ITag><ITag closable>b</ITag></p>' }, { attachTo: document.body })
    const [first, second] = w.findAll('button')
    first!.element.focus()
    await first!.trigger('click')
    expect(document.activeElement).toBe(second!.element)
    w.unmount()
  })
})

describe('IDivider', () => {
  it('divider matches its contract', () => expectContract(IDivider, 'divider'))

  it('is a separator, with text at the side asked for, or vertical', () => {
    const plain = mount(IDivider)
    expect(plain.attributes('role')).toBe('separator')
    expect(plain.find('[data-part="text"]').exists()).toBe(false)

    const left = mount(IDivider, { props: { orientation: 'left' }, slots: { default: 'Advanced' } })
    expect(left.get('[data-part="text"]').text()).toBe('Advanced')
    expect(left.attributes('data-orientation')).toBe('left')
    // The text inside a separator is not read out.
    expect(left.attributes('role')).toBeUndefined()
    expect(mount(IDivider, { slots: { default: 'Or' } }).attributes('data-orientation')).toBe('center')

    const vertical = mount(IDivider, { props: { type: 'vertical' } })
    expect(vertical.attributes('aria-orientation')).toBe('vertical')
    expect(vertical.element.tagName).toBe('SPAN')
    expect(mount(IDivider, { props: { dashed: true } }).classes()).toContain('border-dashed')
  })
})

describe('ISpin', () => {
  it('spin matches its contract', () => expectContract(ISpin, 'spin'))

  it('gives the focus back to the content when loading ends', async () => {
    const w = mount(ISpin, { props: { spinning: false }, slots: { default: '<button id="b">Refresh</button>' }, global: { plugins: [IspaElement] }, attachTo: document.body })
    const button = w.get<HTMLElement>('#b').element
    button.focus()
    await w.setProps({ spinning: true })
    // What a browser does when the content becomes inert; jsdom does not.
    button.blur()
    await w.setProps({ spinning: false })
    await nextTick()
    expect(document.activeElement).toBe(button)
    w.unmount()
  })

  it('spin under reduced motion is static', () => {
    const w = mount(ISpin, { global: { plugins: [IspaElement] } })
    const ring = w.get('[data-part="indicator"]')
    // The turn is switched off under reduced motion: the ring stands still and does not flicker.
    expect(ring.classes()).toEqual(expect.arrayContaining(['animate-spin', 'motion-reduce:animate-none']))
    expect(w.attributes('role')).toBe('status')
    expect(w.text()).toBe('Loading')
  })

  it('covers its content while spinning and frees it afterwards', async () => {
    const w = mount(ISpin, { props: { spinning: true, tip: 'Loading orders' }, slots: { default: '<button id="b">Refresh</button>' }, global: { plugins: [IspaElement] } })
    const content = w.get('[data-part="content"]')
    expect(content.attributes('inert')).toBeDefined()
    expect(content.attributes('aria-busy')).toBe('true')
    expect(w.get('[data-part="overlay"]').text()).toBe('Loading orders')

    await w.setProps({ spinning: false })
    expect(w.find('[data-part="overlay"]').exists()).toBe(false)
    expect(w.get('[data-part="content"]').attributes('inert')).toBeUndefined()
    expect(w.find('#b').exists()).toBe(true)
  })

  it('takes a size, a custom indicator, and renders nothing alone when not spinning', () => {
    expect(mount(ISpin, { props: { size: 'large' } }).get('[data-part="indicator"]').classes()).toContain('size-8')
    expect(mount(ISpin, { props: { size: 'small' } }).get('[data-part="indicator"]').classes()).toContain('size-4')
    const custom = mount(ISpin, { props: { indicator: h('b', { 'data-testid': 'mine' }, '...') } })
    expect(custom.find('[data-testid="mine"]').exists()).toBe(true)
    expect(custom.find('.animate-spin').exists()).toBe(false)
    expect(mount(ISpin, { props: { spinning: false } }).find('[data-part="indicator"]').exists()).toBe(false)
    expect(vi.isMockFunction(h)).toBe(false)
  })
})

describe('state names and accessible names', () => {
  const plugins = { global: { plugins: [IspaElement] } }

  it('badge count speaks the label in place of the dot or the number', () => {
    const w = mount(IBadgeCount, { props: { count: 3, label: '3 unread' }, ...plugins })
    expect(w.get('[data-part="label"]').text()).toBe('3 unread')
    expect(w.get('[data-part="count"]').attributes('aria-hidden')).toBe('true')
  })

  it('tag names the close button after the tag and accepts info and danger', () => {
    const w = mount(ITag, { props: { closable: true, color: 'danger' }, slots: { default: 'Hanoi' }, ...plugins })
    const button = w.get('[data-part="close"]')
    const [self, text] = button.attributes('aria-labelledby')!.split(' ')
    expect(self).toBe(button.attributes('id'))
    expect(text).toBe(w.get('[data-part="label"]').attributes('id'))
    expect(w.classes()).toContain('bg-danger-soft')
  })
})
