import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { IButton, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

// Regression (2026-10-27): pages pass `:to` without `as="router-link"`; i-button rendered a plain <button> that ignored
// `to`, so header actions such as Webmail "Gói dịch vụ" did nothing when clicked.
const makeRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/billing', name: 'billing', component: { template: '<div />' } },
      { path: '/subscriptions', name: 'subscriptions', component: { template: '<div />' } },
    ],
  })

describe('i-button', () => {
  // Ported from base-admin/src/__tests__/components/i-button.spec.ts. Only the mount differs: the package
  // renders RouterLink when the plugin option `router` is true.
  it('renders a router link for `to` even when `as` is left at its default, and navigates on click', async () => {
    const router = makeRouter()
    await router.push('/billing')
    const wrapper = mount(IButton, {
      props: { to: { name: 'subscriptions' } },
      slots: { default: 'Gói dịch vụ' },
      global: { plugins: [router, [IspaElement, { router: true }]] },
    })
    const link = wrapper.get('a')
    expect(link.attributes('href')).toBe('/subscriptions')
    expect(wrapper.find('button').exists()).toBe(false)
    await link.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('subscriptions')
  })

  it('stays a native button without `to`, keeping its submit type', () => {
    const wrapper = mount(IButton, { props: { nativeType: 'submit' }, slots: { default: 'Lưu' } })
    expect(wrapper.get('button').attributes('type')).toBe('submit')
  })

  it('keeps an explicit `as="a"` with href', () => {
    const wrapper = mount(IButton, { props: { as: 'a', href: 'https://example.test' }, slots: { default: 'Mở' } })
    expect(wrapper.get('a').attributes('href')).toBe('https://example.test')
  })

  it('maps primary to brand tokens and ghost/muted/secondary to the ghost classes', () => {
    const classesOf = (variant: string) => mount(IButton, { props: { variant } }).get('button').classes()
    expect(classesOf('primary')).toEqual(expect.arrayContaining(['bg-primary', 'text-on-primary']))
    const ghost = classesOf('ghost')
    expect(ghost).toEqual(expect.arrayContaining(['bg-transparent', 'text-ink-muted']))
    expect(classesOf('muted')).toEqual(expect.arrayContaining(['bg-transparent', 'text-ink-muted']))
    expect(classesOf('secondary')).toContain('bg-transparent')
    expect(classesOf('muted')).not.toContain('bg-gray-50')
  })

  // New cases.
  it('falls back to anchor without router', () => {
    // No vue-router in the app and no plugin: a string target becomes the href.
    const plain = mount(IButton, { props: { to: '/subscriptions' }, slots: { default: 'Plans' } })
    expect(plain.get('a').attributes('href')).toBe('/subscriptions')
    expect(plain.find('button').exists()).toBe(false)

    // A location object cannot be resolved without a router: an anchor with no href, and no crash.
    const object = mount(IButton, { props: { to: { name: 'subscriptions' } } })
    expect(object.get('a').attributes('href')).toBeUndefined()

    // vue-router installed but the plugin option `router` left off: still the anchor.
    const optedOut = mount(IButton, { props: { to: '/billing' }, global: { plugins: [makeRouter(), IspaElement] } })
    expect(optedOut.get('a').attributes('href')).toBe('/billing')

    // Plugin option on but no router in the app: still the anchor.
    const noRouter = mount(IButton, {
      props: { as: 'router-link', to: '/billing' },
      global: { plugins: [[IspaElement, { router: true }]] },
    })
    expect(noRouter.get('a').attributes('href')).toBe('/billing')
  })

  it('does not emit click while loading', async () => {
    const link = mount(IButton, { props: { as: 'a', href: '/x', loading: true } })
    await link.get('a').trigger('click')
    expect(link.emitted('click')).toBeUndefined()

    const button = mount(IButton, { props: { loading: true } })
    await button.get('button').trigger('click')
    expect(button.emitted('click')).toBeUndefined()

    const enabled = mount(IButton)
    await enabled.get('button').trigger('click')
    expect(enabled.emitted('click')).toHaveLength(1)
  })

  it('marks loading as busy and disabled, and shows the spinner instead of the icon slot', () => {
    const w = mount(IButton, { props: { loading: true }, slots: { icon: '<i data-testid="icon" />' } })
    const button = w.get('button')
    expect(button.attributes('aria-busy')).toBe('true')
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('disabled')).toBeDefined()
    expect(w.find('.i-button__icon.animate-spin').exists()).toBe(true)
    // An infinite spin never settles under the reduced-motion clamp, so the ring is static there.
    expect(w.get('.i-button__icon').classes()).toContain('motion-reduce:animate-none')
    expect(w.find('[data-testid="icon"]').exists()).toBe(false)

    const idle = mount(IButton, { slots: { icon: '<i data-testid="icon" />' } })
    expect(idle.get('button').attributes('aria-busy')).toBeUndefined()
    expect(idle.get('button').attributes('aria-disabled')).toBeUndefined()
    expect(idle.find('[data-testid="icon"]').exists()).toBe(true)
  })

  it('takes a disabled link out of the tab order', () => {
    const w = mount(IButton, { props: { as: 'a', href: '/x', disabled: true } })
    expect(w.get('a').attributes('tabindex')).toBe('-1')
    expect(w.get('a').attributes('aria-disabled')).toBe('true')
  })

  it('keeps focus ring on keyboard focus', () => {
    // The source has no focus utilities: the indicator is the `:focus-visible` outline from the tokens base rule
    // (the gate's keyboard check proves it is visible). The button must never switch that outline off.
    for (const variant of ['default', 'primary', 'ghost', 'danger', 'gray']) {
      for (const props of [{ variant }, { variant, disabled: true }]) {
        const classes = mount(IButton, { props }).get('button').classes()
        expect(classes.filter((c) => /outline-(none|hidden|0)|ring-0/.test(c))).toEqual([])
      }
    }
  })

  it('keeps the admin class string for the default button', () => {
    const w = mount(IButton, { attrs: { class: 'ml-2' } })
    expect(w.get('button').attributes('class')).toBe(
      'inline-flex items-center justify-center gap-1.5 font-semibold inset-ring transition-all ' +
        'bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover px-2.5 py-1.5 text-xs rounded-md ml-2',
    )
  })

  it('renders an unknown variant as gray and forwards attributes', () => {
    const w = mount(IButton, { props: { variant: 'nope', block: true }, attrs: { 'data-testid': 'save' } })
    const button = w.get('button')
    expect(button.classes()).toEqual(expect.arrayContaining(['bg-gray-50', 'w-full']))
    expect(button.attributes('data-testid')).toBe('save')
  })

  it('button matches its contract', () => {
    expectContract(IButton, 'button')
  })
})
