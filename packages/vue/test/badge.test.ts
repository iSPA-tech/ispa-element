import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { IBadge, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountBadge = (props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) =>
  mount(IBadge, { props, attrs, slots: { default: 'Editor' } })

describe('IBadge', () => {
  it('type alias maps to variant', () => {
    // 0.x call sites pass `type`, often from data.
    for (const v of ['success', 'warning', 'danger', 'info']) {
      const viaAlias = mountBadge({ type: v })
      expect(viaAlias.classes()).toEqual(expect.arrayContaining([`bg-${v}-soft`, `text-${v}-ink`]))
      expect(mountBadge({ variant: v }).attributes('class')).toBe(viaAlias.attributes('class'))
    }
    expect(mountBadge({ type: 'primary' }).classes()).toEqual(expect.arrayContaining(['bg-primary-soft', 'text-primary-ink']))
    expect(mountBadge({ type: 'secondary' }).classes()).toContain('bg-surface-sunken')
    // The new prop wins when both are given.
    expect(mountBadge({ variant: 'info', type: 'danger' }).classes()).toContain('bg-info-soft')
    expect(mountBadge({ variant: 'default', type: 'danger' }).classes()).toContain('bg-surface')
  })

  it('renders the default variant with a border, and an unknown variant as default', () => {
    const base = mountBadge()
    expect(base.classes()).toEqual(expect.arrayContaining(['bg-surface', 'border-border-strong', 'text-ink']))
    expect(mountBadge({ type: 'whatever-the-database-says' }).attributes('class')).toBe(base.attributes('class'))
    expect(mountBadge({ variant: '' }).attributes('class')).toBe(base.attributes('class'))
    expect(mountBadge({ variant: 'constructor', size: 'toString' }).attributes('class')).toBe(base.attributes('class'))
    expect(base.text()).toBe('Editor')
    expect(base.element.tagName).toBe('SPAN')
  })

  it('has no colours with `none`, so a class of the page gives them', () => {
    const own = mountBadge({ variant: 'none' }, { class: 'gold' }).classes()
    expect(own).toEqual(expect.arrayContaining(['gold', 'px-3', '[:where(&)]:border-transparent']))
    expect(own.filter((name) => /^(?:bg|border|text)-(?!sm$)/.test(name))).toEqual([])
  })

  it('sm size keeps 0.x padding', () => {
    const sm = mountBadge({ size: 'sm' }).classes()
    expect(sm).toEqual(expect.arrayContaining(['px-2', 'py-0', 'text-sm']))
    const md = mountBadge().classes()
    expect(md).toEqual(expect.arrayContaining(['px-3', 'py-0.5', 'text-sm']))
    const lg = mountBadge({ size: 'lg' }).classes()
    expect(lg).toEqual(expect.arrayContaining(['px-4', 'py-1', 'text-base']))
    expect(mountBadge({ size: 'huge' }).attributes('class')).toBe(mountBadge().attributes('class'))
  })

  it('badge dismiss button emits click and dismiss', async () => {
    // Core/admin/pages/user/permission.vue: <i-badge dismiss @click="del(rule.id)">.
    const onClick = vi.fn()
    const w = mountBadge({ dismiss: true }, { onClick })
    const button = w.get('button')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-label')).toBe('Remove')
    await button.trigger('click')
    expect(onClick).toHaveBeenCalledOnce()
    expect(onClick.mock.calls[0]![0]).toBeInstanceOf(Event)
    expect(w.emitted('click')).toHaveLength(1)
    expect(w.emitted('dismiss')).toHaveLength(1)
    // The badge stays: the page removes it in its handler.
    expect(w.text()).toContain('Editor')

    const viaNewProp = mountBadge({ dismissible: true })
    await viaNewProp.get('button').trigger('click')
    expect(viaNewProp.emitted('dismiss')).toHaveLength(1)
  })

  it('emits click only from the remove button, as 0.x did', async () => {
    const onClick = vi.fn()
    const plain = mountBadge({}, { onClick })
    await plain.trigger('click')
    expect(onClick).not.toHaveBeenCalled()
    expect(plain.find('button').exists()).toBe(false)

    const removable = mountBadge({ dismissible: true }, { onClick })
    await removable.trigger('click') // the label, not the button
    expect(onClick).not.toHaveBeenCalled()
  })

  it('shows a decorative dot and adjusts the padding around dot and button', () => {
    const dot = mountBadge({ dot: true })
    expect(dot.get('svg').attributes('aria-hidden')).toBe('true')
    expect(dot.classes()).toContain('pl-2')
    expect(mountBadge({ dot: true, size: 'lg' }).classes()).toContain('pl-2.5')
    expect(mountBadge().find('svg').exists()).toBe(false)
    expect(mountBadge({ dismissible: true }).classes()).toContain('pr-1')
  })

  it('takes the remove label from t', () => {
    const w = mount(IBadge, {
      props: { dismissible: true },
      slots: { default: 'Editor' },
      global: { plugins: [[IspaElement, { t: (key: string, fallback: string) => (key === 'ispa.badge.remove' ? 'Gỡ' : fallback) }]] },
    })
    expect(w.get('button').attributes('aria-label')).toBe('Gỡ')
  })

  it('passes caller classes through', () => {
    expect(mountBadge({}, { class: 'mr-1 mb-1' }).classes()).toEqual(expect.arrayContaining(['i-badge', 'mr-1', 'mb-1']))
  })

  it('badge matches its contract', () => {
    expectContract(IBadge, 'badge')
  })
})
