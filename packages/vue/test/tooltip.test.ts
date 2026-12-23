import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, ref } from 'vue'
import { IButton, ITooltip } from '../src/index.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountTip(template: string, setup: () => Record<string, unknown> = () => ({})) {
  const w = mount({ components: { ITooltip, IButton }, setup, template }, { attachTo: document.body })
  wrappers.push(w)
  return w
}
const tip = () => document.body.querySelector<HTMLElement>('[role="tooltip"]')

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('ITooltip', () => {
  it('tooltip opens on hover and focus', async () => {
    const w = mountTip(`<ITooltip title="Copy the link"><button type="button" id="b">Copy</button></ITooltip>`)
    const button = w.get('#b')
    // No element is added around the trigger.
    expect(button.element.parentElement!.hasAttribute('data-v-app')).toBe(true)
    expect(tip()).toBeNull()

    await button.trigger('mouseenter')
    // The delay has not passed yet.
    vi.advanceTimersByTime(99)
    await flushPromises()
    expect(tip()).toBeNull()
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(tip()!.textContent).toBe('Copy the link')
    expect(button.attributes('aria-describedby')).toBe(tip()!.id)

    await button.trigger('mouseleave')
    vi.advanceTimersByTime(150)
    await flushPromises()
    expect(tip()).toBeNull()
    expect(button.attributes('aria-describedby')).toBeUndefined()

    // Keyboard focus opens it at once; blur closes it.
    await button.trigger('focusin')
    await flushPromises()
    expect(tip()).not.toBeNull()
    await button.trigger('focusout')
    vi.advanceTimersByTime(150)
    await flushPromises()
    expect(tip()).toBeNull()
  })

  it('stays open while the pointer is on the tooltip, and closes on Escape', async () => {
    const w = mountTip(`<ITooltip title="Hint" :mouse-enter-delay="0"><button type="button" id="b">Help</button></ITooltip>`)
    await w.get('#b').trigger('mouseenter')
    await flushPromises()
    await w.get('#b').trigger('mouseleave')
    tip()!.dispatchEvent(new MouseEvent('mouseenter'))
    vi.advanceTimersByTime(500)
    await flushPromises()
    expect(tip()).not.toBeNull()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(tip()).toBeNull()
  })

  it('tooltip on disabled trigger', async () => {
    const w = mountTip(`<ITooltip title="You do not have permission to delete"><IButton disabled>Delete</IButton></ITooltip>`)
    // A disabled button gets no events: a focusable span around it takes them.
    const span = w.get<HTMLElement>('[data-part="trigger"]')
    expect(span.element.tagName).toBe('SPAN')
    expect(span.attributes('tabindex')).toBe('0')
    expect(span.find('button').attributes('disabled')).toBeDefined()

    await span.trigger('mouseenter')
    vi.advanceTimersByTime(100)
    await flushPromises()
    expect(tip()!.textContent).toBe('You do not have permission to delete')
    await span.trigger('mouseleave')
    vi.advanceTimersByTime(150)
    await flushPromises()
    expect(tip()).toBeNull()

    span.element.focus()
    await span.trigger('focusin')
    await flushPromises()
    expect(tip()).not.toBeNull()
    expect(span.attributes('aria-describedby')).toBe(tip()!.id)
  })

  it('takes markup from the title slot, opens nothing without a title, and follows v-model:open', async () => {
    const open = ref(false)
    const w = mountTip(
      `<ITooltip v-model:open="open" placement="bottomLeft"><template #title><b>Bold</b> hint</template><button type="button" id="a">A</button></ITooltip>
       <ITooltip><button type="button" id="b">B</button></ITooltip>`,
      () => ({ open }),
    )
    open.value = true
    await flushPromises()
    expect(tip()!.querySelector('b')!.textContent).toBe('Bold')

    await w.get('#a').trigger('mouseleave')
    vi.advanceTimersByTime(150)
    await flushPromises()
    expect(open.value).toBe(false)
    expect(tip()).toBeNull()

    await w.get('#b').trigger('mouseenter')
    vi.advanceTimersByTime(500)
    await flushPromises()
    expect(tip()).toBeNull()
  })

  it('finds the new trigger when the wrapped element changes, and cleans up on unmount', async () => {
    const first = ref(true)
    const w = mountTip(`<ITooltip title="Hint" :mouse-enter-delay="0"><button v-if="first" type="button" id="a">A</button><a v-else href="#" id="b">B</a></ITooltip>`, () => ({ first }))
    first.value = false
    await flushPromises()
    await w.get('#b').trigger('mouseenter')
    await flushPromises()
    expect(tip()).not.toBeNull()
    w.unmount()
    expect(tip()).toBeNull()
  })

  it('tooltip matches its contract', () => {
    expectContract(ITooltip, 'tooltip')
    expect(h(ITooltip)).toBeTruthy()
  })

  it('uses Escape up while it is open, and leaves the key alone when it is closed', async () => {
    const w = mountTip(`<ITooltip title="Hint"><button type="button" id="b">Help</button></ITooltip>`)
    await w.get('#b').trigger('focusin')
    await flushPromises()
    const escape = () => {
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      w.get('#b').element.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(escape()).toBe(true)
    await flushPromises()
    expect(escape()).toBe(false)
  })

  it('keeps the focus when the trigger becomes disabled and when it is ready again', async () => {
    const saving = ref(false)
    const w = mountTip(`<ITooltip title="Save"><IButton :disabled="saving">Save</IButton></ITooltip>`, () => ({ saving }))
    w.get('button').element.focus()
    saving.value = true
    await flushPromises()
    expect(document.activeElement).toBe(w.get('[data-part="trigger"]').element)
    saving.value = false
    await flushPromises()
    expect(document.activeElement).toBe(w.get('button').element)
    // Focus elsewhere is left alone.
    ;(document.activeElement as HTMLElement).blur()
    saving.value = true
    await flushPromises()
    expect(document.activeElement).toBe(document.body)
  })

  it('puts no wrapper around a loading button, which keeps the focus itself', async () => {
    const saving = ref(false)
    const w = mountTip(`<ITooltip title="Save"><IButton :loading="saving">Save</IButton></ITooltip>`, () => ({ saving }))
    const button = w.get('button').element
    button.focus()
    saving.value = true
    await flushPromises()
    expect(w.find('[data-part="trigger"]').exists()).toBe(false)
    expect(document.activeElement).toBe(button)
  })
})
