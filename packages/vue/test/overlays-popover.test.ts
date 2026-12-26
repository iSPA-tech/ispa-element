import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import IPopover from '../src/components/i-popover.vue'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountView(template: string, setup: () => Record<string, unknown> = () => ({})) {
  const w = mount({ components: { IPopover }, setup, template }, { attachTo: document.body })
  wrappers.push(w)
  return w
}
const panel = () => document.body.querySelector<HTMLElement>('.i-popover')

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('IPopover', () => {
  it('popover with a hover trigger opens after 0.15s', async () => {
    vi.useFakeTimers()
    const w = mountView(`<IPopover trigger="hover" title="Columns"><template #content><p>Body</p></template><button id="t" type="button">Columns</button></IPopover>`)
    await w.get('#t').trigger('mouseenter')
    vi.advanceTimersByTime(149)
    await flushPromises()
    expect(panel()).toBeNull()
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(panel()!.getAttribute('role')).toBe('dialog')
    expect(panel()!.querySelector('[data-part="content"]')!.textContent).toBe('Body')
    await w.get('#t').trigger('mouseleave')
    vi.advanceTimersByTime(100)
    await flushPromises()
    expect(panel()).toBeNull()
  })

  it('popover click toggles and closes on outside click and Esc, returning focus', async () => {
    const onOpen = vi.fn()
    const w = mountView(`<IPopover trigger="click" title="T" @open-change="onOpen"><template #content>Body</template><button id="t" type="button">Open</button></IPopover>`, () => ({ onOpen }))
    const t = w.get('#t')
    expect(t.attributes('aria-expanded')).toBe('false')
    await t.trigger('click')
    await flushPromises()
    expect(panel()).not.toBeNull()
    expect(t.attributes('aria-expanded')).toBe('true')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(panel()).toBeNull()
    await t.trigger('click')
    await flushPromises()
    ;(panel() as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(t.element)
    expect(onOpen.mock.calls.map((c) => c[0])).toEqual([true, false, true, false])
    // Hover does nothing for a click trigger.
    vi.useFakeTimers()
    await t.trigger('mouseenter')
    vi.advanceTimersByTime(500)
    await flushPromises()
    expect(panel()).toBeNull()
  })

  it('popover opens on click by default, moves the focus into its content and gives it back', async () => {
    const w = mountView(`<IPopover title="T"><template #content><button type="button" id="in">Apply</button></template><button id="t" type="button">Open</button></IPopover>`)
    const t = w.get<HTMLElement>('#t')
    await t.trigger('click')
    await flushPromises()
    expect(document.activeElement!.id).toBe('in')
    // Tab past the last control goes on from the trigger.
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    await flushPromises()
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(t.element)
  })

  it('popover focus trigger opens on focus', async () => {
    const w = mountView(`<IPopover trigger="focus"><template #content>Body</template><input id="t" /></IPopover>`)
    await w.get('#t').trigger('focusin')
    await flushPromises()
    expect(panel()).not.toBeNull()
    await w.get('#t').trigger('focusout')
    await new Promise((r) => setTimeout(r, 150))
    await flushPromises()
    expect(panel()).toBeNull()
  })

  it('popover title as prop and slot, and the footprint', async () => {
    const open = ref(true)
    mountView(`<IPopover v-model="open" trigger="click" title="Prop title"><template #content>Body</template><button type="button">x</button></IPopover>`, () => ({ open }))
    await flushPromises()
    const title = panel()!.querySelector<HTMLElement>('[data-part="title"]')!
    expect(title.textContent).toBe('Prop title')
    expect(panel()!.getAttribute('aria-labelledby')).toBe(title.id)
    for (const c of ['p-3', 'rounded-lg', 'shadow-md']) expect(panel()!.className, c).toContain(c)
    for (const c of ['font-semibold', 'mb-2', 'min-w-[177px]', 'text-sm']) expect(title.className, c).toContain(c)
    open.value = false
    await flushPromises()
    expect(panel()).toBeNull()
    mountView(`<IPopover :model-value="true"><template #title>Slot title</template><template #content>Body</template><button type="button">x</button></IPopover>`)
    await flushPromises()
    expect(panel()!.querySelector('[data-part="title"]')!.textContent).toBe('Slot title')
  })

  it('popover without a title has no heading and v-model emits', async () => {
    const open = ref(false)
    const w = mountView(`<IPopover v-model="open" trigger="click"><template #content>Only content</template><button id="t" type="button">x</button></IPopover>`, () => ({ open }))
    await w.get('#t').trigger('click')
    await flushPromises()
    expect(open.value).toBe(true)
    expect(panel()!.querySelector('[data-part="title"]')).toBeNull()
    expect(panel()!.hasAttribute('aria-labelledby')).toBe(false)
  })

  it('matches the popover contract', () => expectContract(IPopover, 'popover'))

  it('overlayClassName, overlayStyle and overlayInnerStyle go to the panel', async () => {
    const calls: Array<[string, string, string]> = []
    const original = CSSStyleDeclaration.prototype.setProperty
    vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty').mockImplementation(function (this: CSSStyleDeclaration, name: string, value: string | null, priority?: string) {
      calls.push([name, String(value), priority ?? ''])
      return original.call(this, name, value, priority)
    })
    const w = mountView(
      `<IPopover trigger="click" overlay-class-name="page-pop" :overlay-style="{ maxWidth: '300px' }" :overlay-inner-style="{ padding: '0px' }"><template #content>B</template><button id="t" type="button">x</button></IPopover>`,
    )
    await w.get('#t').trigger('click')
    await flushPromises()
    const el = panel()!
    expect(el.classList.contains('page-pop')).toBe(true)
    expect(el.style.getPropertyValue('max-width')).toBe('300px')
    expect(calls).toContainEqual(['max-width', '300px', 'important'])
    expect(el.style.getPropertyValue('padding')).toBe('0px')
    expect(calls).toContainEqual(['padding', '0px', 'important'])
  })

  it('Escape does not take the focus from another field, and with trigger focus Tab out of the panel closes it', async () => {
    mountView(`<div><IPopover trigger="focus"><button type="button" id="t">Open</button><template #content><a href="#" id="in">Link</a></template></IPopover><input id="other"></div>`)
    const other = document.getElementById('other')!
    document.getElementById('t')!.focus()
    await flushPromises()
    document.getElementById('in')!.focus()
    other.focus()
    await new Promise((resolve) => setTimeout(resolve, 150))
    expect(panel()).toBeNull()
    document.getElementById('t')!.focus()
    await flushPromises()
    other.focus()
    other.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await flushPromises()
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(other)
  })
})
