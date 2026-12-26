import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import IDrawer from '../src/components/i-drawer.vue'
import IModal from '../src/components/i-modal.vue'
import { ISelect, ISelectOption, IspaElement } from '../src/index.ts'

// jsdom has no modal dialogs: the two methods the components call are stood in for.
beforeAll(() => {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal?: () => void; close?: () => void }
  proto.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  proto.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

const wrappers: Array<{ unmount(): void }> = []
function mountSelect(count: number) {
  const options = Array.from({ length: count }, (_, i) => ({ label: `Option ${i}`, value: i }))
  const w = mount(
    { components: { ISelect, ISelectOption }, setup: () => ({ options, value: ref(null) }), template: '<ISelect v-model="value" :options="options" />' },
    { attachTo: document.body, global: { plugins: [IspaElement] } },
  )
  wrappers.push(w)
  return w
}
const listbox = () => document.body.querySelector<HTMLElement>('[role="listbox"]')
const options = () => Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]'))
const open = async (w: ReturnType<typeof mountSelect>) => {
  await w.get('[data-part="selector"]').trigger('mousedown')
  await flushPromises()
}
const only = (el: Element, prefix: RegExp) => [...el.classList].filter((c) => prefix.test(c))

afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount()
  vi.restoreAllMocks()
})

describe('expressive floating layers', () => {
  describe('with the layout of a select at the bottom of a 800px viewport', () => {
    // jsdom has no layout, so the geometry floating-ui reads is stood in for. The helper itself (anchorTo, with its
    // flip middleware) is the real one: only the numbers it measures are fixed.
    beforeEach(() => {
      vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1200)
      vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
      vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1200)
      vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800)
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const isPanel = this.getAttribute('role') === 'listbox'
        const box = isPanel ? { x: 100, y: 0, width: 200, height: 200 } : { x: 100, y: 760, width: 200, height: 32 }
        return { ...box, top: box.y, left: box.x, right: box.x + box.width, bottom: box.y + box.height, toJSON: () => box } as DOMRect
      })
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200)
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200)
    })

    it('panel origin follows flip', async () => {
      const w = mountSelect(4)
      await open(w)
      await vi.waitFor(() => expect(listbox()!.dataset.placement).toMatch(/^top/))
      // The origin follows the side that data-placement reports, whichever side the panel ends up on.
      expect(listbox()!.className).toContain('expressive:data-[placement^=top]:origin-bottom')
      expect(listbox()!.className).toContain('expressive:data-[placement^=bottom]:origin-top')
    })
  })

  it('rapid open close leaves no ghost panel', async () => {
    const w = mountSelect(4)
    await w.get('[data-part="selector"]').trigger('mousedown')
    await w.get('input[role="combobox"]').trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(listbox()).toBeNull()
    // Open, close, open, close again within one tick.
    await w.get('[data-part="selector"]').trigger('mousedown')
    await w.get('input[role="combobox"]').trigger('keydown', { key: 'Escape' })
    await w.get('[data-part="selector"]').trigger('mousedown')
    await w.get('input[role="combobox"]').trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(listbox()).toBeNull()
  })

  it('options stagger caps at 8', async () => {
    const w = mountSelect(12)
    await open(w)
    const staggered = options().filter((o) => o.style.getPropertyValue('--i') !== '')
    expect(staggered).toHaveLength(8)
    expect(staggered.map((o) => o.style.getPropertyValue('--i'))).toEqual(['0', '1', '2', '3', '4', '5', '6', '7'])
    expect(staggered[0]!.className).toContain('expressive:[animation-delay:calc(var(--i)*15ms)]')
    // No option carries an unprefixed animation: without the switch nothing moves.
    expect(options().flatMap((o) => only(o, /^animate-/))).toEqual([])
  })

  it('floating panel pops in only under the switch', async () => {
    const w = mountSelect(4)
    await open(w)
    expect(listbox()!.className).toContain('expressive:animate-pop-in')
    expect(listbox()!.className).toContain('expressive:[animation-duration:160ms]')
  })

  it('glass only under depth', async () => {
    const w = mountSelect(4)
    await open(w)
    const classes = [...listbox()!.classList]
    for (const name of ['bg-glass', 'backdrop-blur-md', 'inset-ring-glass-line', 'shadow-lift']) {
      expect(classes, name).toContain(`depth:${name}`)
      expect(classes, `unprefixed ${name}`).not.toContain(name)
    }
  })

  it('modal pop-in only under the switch', async () => {
    const open = ref(true)
    const w = mount({ components: { IModal }, setup: () => ({ open }), template: '<IModal v-model="open" title="T"><p>Body</p></IModal>' }, { attachTo: document.body })
    wrappers.push(w)
    await flushPromises()
    const panel = document.querySelector<HTMLElement>('.i-modal__panel')!
    expect(panel.className).toContain('expressive:animate-pop-in')
    expect(panel.className).toContain('expressive:[animation-duration:220ms]')
    expect(only(panel, /^animate-/)).toEqual([])
    // The dark area fades with a transition, in and out, in both motion presets.
    expect(document.querySelector('dialog.i-modal')!.className).toContain('starting:open:opacity-0')
  })

  it('drawer slides in from its side with or without the switch', async () => {
    const open = ref(true)
    const w = mount({ components: { IDrawer }, setup: () => ({ open }), template: '<IDrawer v-model="open" title="T" placement="left"><p>Body</p></IDrawer>' }, { attachTo: document.body })
    wrappers.push(w)
    await flushPromises()
    const panel = document.querySelector<HTMLElement>('.i-drawer__panel')!
    expect(only(panel, /^animate-/)).toEqual(['animate-drawer-in'])
    // The slide takes its time from the motion tokens and is off when the system asks for less motion.
    expect(panel.className).toContain('motion-reduce:animate-none')
    expect(panel.className).toContain('[--drawer-x:-100%]')
    // `overflow-hidden` can still be scrolled by the focus, which took the slide away on the right and at the bottom.
    const root = document.querySelector('dialog.i-drawer')!
    expect(root.classList).toContain('overflow-clip')
    expect(root.classList).not.toContain('overflow-hidden')
  })
})
