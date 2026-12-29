import { flushPromises, mount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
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
  it('is a link when it has an href, and an unknown variant is gray whatever its name', () => {
    const w = mount(IButton, { props: { href: '/x' } })
    expect(w.element.tagName).toBe('A')
    expect(w.attributes('href')).toBe('/x')
    expect(mount(IButton, { props: { variant: 'constructor' } }).attributes('class')).toBe(mount(IButton, { props: { variant: 'gray' } }).attributes('class'))
  })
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

  it('keeps a loading button focusable and stops its presses, form submits and page listeners', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const onNative = vi.fn()
    const w = mount({ components: { IButton }, setup: () => ({ onSubmit, onNative, loading: ref(true) }), template: '<form @submit="onSubmit"><IButton native-type="submit" :loading="loading" @click.once="onNative">Save</IButton></form>' }, { attachTo: document.body })
    const button = w.get('button').element
    button.focus()
    expect(document.activeElement).toBe(button)
    button.click()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(onNative).not.toHaveBeenCalled()
    ;(w.vm as unknown as { loading: boolean }).loading = false
    await nextTick()
    expect(document.activeElement).toBe(button)
    button.click()
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onNative).toHaveBeenCalledTimes(1)
    w.unmount()

    const link = mount(IButton, { props: { as: 'a', href: '/x', loading: true } }).get('a')
    expect(link.attributes('tabindex')).toBeUndefined()
    expect(mount(IButton, { props: { as: 'a', href: '/x', loading: true, disabled: true } }).get('a').attributes('tabindex')).toBe('-1')
    expect(mount(IButton, { props: { loading: true, disabled: true } }).get('button').attributes('disabled')).toBeDefined()
  })

  it('stops its form from being sent another way while loading', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const loading = ref(true)
    // jsdom has no implicit submission: the browser clicks the first submit button on Enter in a field, as here.
    const w = mount(
      { components: { IButton }, setup: () => ({ onSubmit, loading }), template: '<form @submit="onSubmit"><input name="q"><button type="submit" data-other>Draft</button><IButton native-type="submit" :loading="loading">Publish</IButton></form>' },
      { attachTo: document.body },
    )
    const form = w.get('form').element
    w.get<HTMLButtonElement>('[data-other]').element.click()
    form.requestSubmit()
    expect(onSubmit).not.toHaveBeenCalled()
    loading.value = false
    await nextTick()
    w.get<HTMLButtonElement>('[data-other]').element.click()
    form.requestSubmit()
    expect(onSubmit).toHaveBeenCalledTimes(2)
    w.unmount()
  })

  it('stops a loading submit button that stands outside its form, and leaves other forms alone', () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const onOther = vi.fn((event: Event) => event.preventDefault())
    const w = mount(
      { components: { IButton }, setup: () => ({ onSubmit, onOther }), template: '<div><form id="profile" @submit="onSubmit" /><form @submit="onOther" data-other /><IButton native-type="submit" form="profile" loading>Save</IButton></div>' },
      { attachTo: document.body },
    )
    const [mine, other] = w.findAll<HTMLFormElement>('form')
    w.get('button').element.click()
    mine!.element.requestSubmit()
    other!.element.requestSubmit()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(onOther).toHaveBeenCalledTimes(1)
    w.unmount()
  })

  it('sends the form once on a double click', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const loading = ref(false)
    const w = mount(
      { components: { IButton }, setup: () => ({ onSubmit, loading }), template: '<form @submit="onSubmit"><IButton native-type="submit" :loading="loading" @click="loading = true">Save</IButton></form>' },
      { attachTo: document.body },
    )
    const button = w.get('button').element
    await new Promise((resolve) => setTimeout(resolve, 2))
    button.click()
    await nextTick()
    button.click()
    expect(onSubmit).toHaveBeenCalledTimes(1)
    w.unmount()
  })

  it('a loading button with the form attribute stops only the form it names, not the one around it', () => {
    const onProfile = vi.fn((event: Event) => event.preventDefault())
    const onAround = vi.fn((event: Event) => event.preventDefault())
    const w = mount(
      { components: { IButton }, setup: () => ({ onProfile, onAround }), template: '<div><form id="profile" @submit="onProfile" /><form data-around @submit="onAround"><button type="submit">Find</button><IButton native-type="submit" form="profile" loading>Save</IButton></form></div>' },
      { attachTo: document.body },
    )
    w.get<HTMLFormElement>('#profile').element.requestSubmit()
    w.get<HTMLButtonElement>('[data-around] button').element.click()
    expect(onProfile).not.toHaveBeenCalled()
    expect(onAround).toHaveBeenCalledTimes(1)
    w.unmount()
  })

  it('lets the form be sent again as soon as the loading button is gone', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const shown = ref(true)
    const w = mount(
      { components: { IButton }, setup: () => ({ onSubmit, shown }), template: '<form @submit="onSubmit"><IButton v-if="shown" native-type="submit" loading>Save</IButton></form>' },
      { attachTo: document.body },
    )
    w.get('form').element.requestSubmit()
    expect(onSubmit).not.toHaveBeenCalled()
    shown.value = false
    await nextTick()
    w.get('form').element.requestSubmit()
    expect(onSubmit).toHaveBeenCalledTimes(1)
    w.unmount()
  })

  it('lets the click that switches loading on submit the form', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const loading = ref(false)
    const w = mount(
      { components: { IButton }, setup: () => ({ onSubmit, loading }), template: '<form @submit="onSubmit"><IButton native-type="submit" :loading="loading" @click.prevent="loading = true">Save</IButton></form>' },
      { attachTo: document.body },
    )
    const button = w.get('button').element
    // Vue skips a listener that was attached in the same millisecond as the event, so the click waits for the next one.
    await new Promise((resolve) => setTimeout(resolve, 2))
    button.click()
    // A real browser renders the new `loading` between the page's click handler and the submit.
    await nextTick()
    w.get('form').element.requestSubmit(button)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    button.click()
    w.get('form').element.requestSubmit(button)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    w.unmount()
  })

  it('a loading link neither navigates nor emits click, and stays focusable', () => {
    const w = mount(IButton, { props: { as: 'a', href: '/x', loading: true }, attachTo: document.body })
    const link = w.get('a').element
    link.focus()
    expect(document.activeElement).toBe(link)
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    link.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(w.emitted('click')).toBeUndefined()
    w.unmount()
  })

  it('the danger prop is the destructive mark; the deprecated danger variant keeps its soft look', () => {
    const classes = (props: Record<string, unknown>) => mount(IButton, { props }).classes()
    expect(classes({ variant: 'danger' })).toEqual(expect.arrayContaining(['bg-danger-soft', 'text-danger-ink']))
    expect(classes({ danger: true })).toEqual(expect.arrayContaining(['inset-ring-danger', 'text-danger-ink']))
  })

  it('an unknown size is base', () => {
    expect(mount(IButton, { props: { size: 'huge' } }).classes()).toEqual(mount(IButton).classes())
  })

  it('marks loading as busy and inactive, and shows the spinner instead of the icon slot', () => {
    const w = mount(IButton, { props: { loading: true }, slots: { icon: '<i data-testid="icon" />' } })
    const button = w.get('button')
    expect(button.attributes('aria-busy')).toBe('true')
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.attributes('disabled')).toBeUndefined()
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

  it('keeps the admin class string for the default button, at the old admin normal weight', () => {
    const w = mount(IButton, { attrs: { class: 'ml-2' } })
    expect(w.get('button').attributes('class')).toBe(
      'inline-flex items-center justify-center gap-1.5 font-normal inset-ring transition-all ' +
        'bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover h-(--control-h) px-3 text-sm rounded-md ' +
        'expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px forced-colors:border forced-colors:border-[ButtonText] ml-2',
    )
  })

  it('has the 0.x styles: link, dashed, and danger and ghost on the variants that take them', () => {
    const look = (props: Record<string, unknown>) => mount(IButton, { props }).classes()
    expect(look({ variant: 'link' })).toEqual(expect.arrayContaining(['bg-transparent', 'text-primary-ink']))
    expect(look({ variant: 'dashed' })).toEqual(expect.arrayContaining(['outline-dashed', 'outline-border-strong']))
    // The text button: full text colour, no edge; ghost is the muted one.
    expect(look({ variant: 'text' })).toEqual(expect.arrayContaining(['bg-transparent', 'text-ink', 'hover:bg-surface-sunken', 'inset-ring-transparent']))
    expect(look({ variant: 'ghost' })).toContain('text-ink-muted')
    expect(look({ variant: 'text', danger: true })).toContain('text-danger-ink')
    // danger keeps the style of the variant: filled, outlined, or text.
    expect(look({ variant: 'primary', danger: true })).toEqual(expect.arrayContaining(['bg-danger', 'text-white']))
    expect(look({ danger: true })).toEqual(expect.arrayContaining(['bg-surface', 'text-danger-ink', 'inset-ring-danger']))
    expect(look({ variant: 'link', danger: true })).toEqual(expect.arrayContaining(['bg-transparent', 'text-danger-ink']))
    expect(look({ variant: 'ghost', danger: true })).toContain('hover:bg-danger-soft')
    // ghost drops the fill and keeps the edge.
    expect(look({ variant: 'primary', ghost: true })).toEqual(expect.arrayContaining(['bg-transparent', 'inset-ring-primary']))
    expect(look({ variant: 'primary', ghost: true, danger: true })).toEqual(expect.arrayContaining(['bg-transparent', 'inset-ring-danger']))
    // A variant without that style ignores the modifier, and a disabled button looks disabled.
    expect(look({ variant: 'success', danger: true })).toContain('bg-success-soft')
    // A disabled primary is the grey disabled button, whatever its modifiers.
    expect(look({ variant: 'primary', danger: true, disabled: true })).toContain('bg-surface')
  })

  it('renders the icon prop, a VNode or a component, and the slot wins', () => {
    const Icon = { render: () => h('i', { class: 'from-component' }) }
    expect(mount(IButton, { props: { icon: h('i', { class: 'from-vnode' }) }, slots: { default: 'Save' } }).find('i.from-vnode').exists()).toBe(true)
    expect(mount(IButton, { props: { icon: Icon } }).find('i.from-component').exists()).toBe(true)
    const both = mount(IButton, { props: { icon: Icon }, slots: { icon: () => h('b', { class: 'from-slot' }) } })
    expect(both.find('b.from-slot').exists()).toBe(true)
    expect(both.find('i.from-component').exists()).toBe(false)
    // While loading, the spinner takes the icon's place.
    expect(mount(IButton, { props: { icon: Icon, loading: true } }).find('i.from-component').exists()).toBe(false)
  })

  it('base is 32px, between sm and md', () => {
    expect(mount(IButton, { props: { size: 'base' } }).classes()).toEqual(expect.arrayContaining(['h-(--control-h)', 'text-sm']))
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

describe('IButton old admin parity for the admin colour buttons', () => {
  it('a disabled primary button looks like a disabled default one, as the old admin draws it; a loading one keeps its colour', () => {
    const disabled = mount(IButton, { props: { variant: 'primary', disabled: true } }).classes()
    expect(disabled).toContain('bg-surface')
    expect(disabled).not.toContain('bg-primary')
    const loading = mount(IButton, { props: { variant: 'primary', loading: true } }).classes()
    expect(loading).toContain('bg-primary')
  })

  it('has the solid and outline colours of the admin buttons it replaces', () => {
    const classes = (variant: string) => mount(IButton, { props: { variant } }).classes()
    expect(classes('solid-green')).toEqual(expect.arrayContaining(['bg-green-700', 'text-white']))
    expect(classes('solid-cyan')).toEqual(expect.arrayContaining(['bg-cyan-700', 'text-white']))
    expect(classes('solid-yellow')).toEqual(expect.arrayContaining(['bg-yellow-400', 'text-gray-900']))
    expect(classes('solid-indigo')).toEqual(expect.arrayContaining(['bg-indigo-600', 'text-white']))
    expect(classes('outline-green')).toEqual(expect.arrayContaining(['bg-surface', 'text-green-700', 'inset-ring-green-400']))
    expect(classes('outline-cyan')).toEqual(expect.arrayContaining(['bg-surface', 'text-cyan-700', 'inset-ring-cyan-400']))
    // Disabled, they look like any disabled button.
    expect(mount(IButton, { props: { variant: 'solid-green', disabled: true } }).classes()).toContain('bg-surface')
  })
})
