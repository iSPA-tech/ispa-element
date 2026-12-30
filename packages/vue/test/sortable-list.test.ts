import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { ISortableList, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const ITEMS = [
  { id: 'a', label: 'Mass times' },
  { id: 'b', label: 'Lễ Giáng Sinh' },
  { id: 'c', label: 'Contact' },
]

const mountIt = (props: Record<string, unknown> = {}, slots = {}) =>
  mount(ISortableList, { props: { modelValue: ITEMS, ...props }, slots, attachTo: document.body, global: { plugins: [IspaElement] } })

const handles = (w: ReturnType<typeof mountIt>) => w.findAll('[data-part="handle"]')
const order = (w: ReturnType<typeof mountIt>) => w.findAll('li').map((li) => li.attributes('data-key'))
const live = (w: ReturnType<typeof mountIt>) => w.get('[data-part="live"]').text()

describe('ISortableList', () => {
  it('renders a list with one handle named "Move {label}" for each item', () => {
    const w = mountIt()
    expect(w.findAll('ul > li')).toHaveLength(3)
    expect(handles(w).map((h) => h.attributes('aria-label'))).toEqual(['Move Mass times', 'Move Lễ Giáng Sinh', 'Move Contact'])
    expect(handles(w)[0]!.attributes('aria-pressed')).toBe('false')
    expect(handles(w)[0]!.classes()).toContain('touch-none')
  })

  it('null, as an API gives for an empty list, is an empty list', async () => {
    const w = mountIt({ modelValue: null })
    expect(w.findAll('ul > li')).toHaveLength(0)
    await w.setProps({ modelValue: ITEMS })
    await w.setProps({ modelValue: null })
    expect(w.findAll('ul > li')).toHaveLength(0)
  })

  describe('a list that the page changes', () => {
    const row = (id: string, label = id) => ({ id, label })
    function live() {
      const rows = ref([row('a'), row('b'), row('c')])
      const change = vi.fn()
      const w = mount({ components: { ISortableList }, setup: () => ({ rows, change }), template: '<ISortableList v-model="rows" @change="change" />' }, { attachTo: document.body, global: { plugins: [IspaElement] } })
      const press = (at: number, key: string) => w.findAll('[data-part="handle"]')[at]!.trigger('keydown', { key })
      return { rows, change, w, press, shown: () => w.findAll('li').map((li) => li.attributes('data-key')), model: () => rows.value.map((r) => r.id) }
    }

    it('in place, with push or splice, is shown and is not lost with the next move', async () => {
      const f = live()
      f.rows.value.push(row('d'))
      f.rows.value.splice(1, 1)
      await nextTick()
      expect(f.shown()).toEqual(['a', 'c', 'd'])
      await f.press(0, ' ')
      await f.press(0, 'End')
      await f.press(2, ' ')
      expect(f.model()).toEqual(['c', 'd', 'a'])
    })

    it('while an item is in the hand: the drop keeps the new rows, the new values and the rows that are gone', async () => {
      const f = live()
      await f.press(0, ' ')
      await f.press(0, 'ArrowDown')
      f.rows.value = [row('a', 'A new'), row('c'), row('d')]
      await nextTick()
      expect(f.shown()).toEqual(['b', 'a', 'c'])
      await f.press(1, ' ')
      expect(f.model()).toEqual(['a', 'c', 'd'])
      expect(f.rows.value[0]!.label).toBe('A new')
      expect(f.shown()).toEqual(['a', 'c', 'd'])
    })

    it('while an item is in the hand: rows that have no key yet are each kept once, in their order', async () => {
      const f = live()
      const [n1, n2] = [{ id: null, label: 'n1' }, { id: null, label: 'n2' }] as unknown as Array<ReturnType<typeof row>>
      f.rows.value = [row('a'), n1!, n2!]
      await nextTick()
      const labels = () => f.rows.value.map((item) => item.label)
      await f.press(0, ' ')
      await f.press(0, 'ArrowDown')
      f.rows.value.push(row('z', 'z'))
      await nextTick()
      await f.press(1, ' ')
      expect(labels()).toEqual(['n1', row('a').label, 'n2', 'z'])
      // A row without a key is the one that moves.
      await f.press(2, ' ')
      await f.press(2, 'ArrowUp')
      f.rows.value.push(row('y', 'y'))
      await nextTick()
      await f.press(1, ' ')
      expect(labels()).toEqual(['n1', 'n2', row('a').label, 'z', 'y'])
      expect(f.change).toHaveBeenLastCalledWith(expect.objectContaining({ from: 2, to: 1 }))
    })

    it('while an item is in the hand: Escape shows the list of the page, and an item that is gone is not dropped', async () => {
      const f = live()
      await f.press(0, ' ')
      f.rows.value = [row('b'), row('c')]
      await nextTick()
      await f.press(0, 'Escape')
      expect(f.shown()).toEqual(['b', 'c'])
      await f.press(1, ' ')
      await f.press(1, 'Home')
      f.rows.value = [row('b'), row('d')]
      await nextTick()
      await f.press(0, ' ')
      expect(f.model()).toEqual(['b', 'd'])
      expect(f.shown()).toEqual(['b', 'd'])
      expect(f.change).not.toHaveBeenCalled()
    })
  })

  it('points every handle to the visually hidden instructions', () => {
    const w = mountIt()
    const id = handles(w)[0]!.attributes('aria-describedby')!
    const help = document.getElementById(id)!
    expect(help.textContent).toBe('Press Space to pick up. Use the arrow keys to move, Space to drop, Escape to cancel. Or press one handle, then another, to move the item there.')
    expect(help.classList).toContain('sr-only')
    expect(w.get('[data-part="live"]').attributes('aria-live')).toBe('assertive')
  })

  it('reads the label from a function and draws the item slot', () => {
    const w = mountIt({ itemLabel: (item: { label: string }) => item.label.toUpperCase() }, { item: ({ item, index }: { item: { id: string }; index: number }) => `row ${index}: ${item.id}` })
    expect(handles(w)[1]!.attributes('aria-label')).toBe('Move LỄ GIÁNG SINH')
    expect(w.findAll('[data-part="content"]').map((c) => c.text())).toEqual(['row 0: a', 'row 1: b', 'row 2: c'])
  })

  it('runs the keyboard sequence: one emit, on the drop, with the new order', async () => {
    const w = mountIt()
    const first = () => handles(w)[0]!
    await first().trigger('keydown', { key: ' ' })
    expect(first().attributes('aria-pressed')).toBe('true')
    expect(live(w)).toBe('Mass times picked up, position 1 of 3.')

    await first().trigger('keydown', { key: 'ArrowDown' })
    expect(live(w)).toBe('Mass times, position 2 of 3.')
    expect(order(w)).toEqual(['b', 'a', 'c'])
    // Nothing is emitted while the item is in the hand.
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.emitted('change')).toBeUndefined()

    await handles(w)[1]!.trigger('keydown', { key: 'ArrowDown' })
    expect(live(w)).toBe('Mass times, position 3 of 3.')
    await handles(w)[2]!.trigger('keydown', { key: 'Enter' })
    expect(live(w)).toBe('Mass times dropped at position 3 of 3.')

    expect(w.emitted('update:modelValue')).toHaveLength(1)
    expect((w.emitted('update:modelValue')![0]![0] as typeof ITEMS).map((i) => i.id)).toEqual(['b', 'c', 'a'])
    expect(w.emitted('change')).toHaveLength(1)
    expect(w.emitted('change')![0]![0]).toEqual({ from: 0, to: 2, item: ITEMS[0] })
    expect(handles(w)[2]!.attributes('aria-pressed')).toBe('false')
  })

  it('keeps the focus on the handle of the moved item', async () => {
    const w = mountIt()
    ;(handles(w)[0]!.element as HTMLElement).focus()
    await handles(w)[0]!.trigger('keydown', { key: ' ' })
    await handles(w)[0]!.trigger('keydown', { key: 'ArrowDown' })
    await w.vm.$nextTick()
    expect(document.activeElement).toBe(handles(w)[1]!.element)
    await handles(w)[1]!.trigger('keydown', { key: 'End' })
    await w.vm.$nextTick()
    expect(document.activeElement).toBe(handles(w)[2]!.element)
    expect(order(w)).toEqual(['b', 'c', 'a'])
    await handles(w)[2]!.trigger('keydown', { key: 'Home' })
    await w.vm.$nextTick()
    expect(document.activeElement).toBe(handles(w)[0]!.element)
  })

  it('Escape puts the item back and emits nothing', async () => {
    const w = mountIt()
    await handles(w)[0]!.trigger('keydown', { key: ' ' })
    await handles(w)[0]!.trigger('keydown', { key: 'ArrowDown' })
    await handles(w)[1]!.trigger('keydown', { key: 'ArrowDown' })
    expect(order(w)).toEqual(['b', 'c', 'a'])
    await handles(w)[2]!.trigger('keydown', { key: 'Escape' })
    expect(order(w)).toEqual(['a', 'b', 'c'])
    expect(live(w)).toBe('Move cancelled. Mass times is back at position 1.')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.emitted('change')).toBeUndefined()
    expect(handles(w)[0]!.attributes('aria-pressed')).toBe('false')
  })

  it('Tab drops the item first and is not prevented', async () => {
    const w = mountIt()
    await handles(w)[1]!.trigger('keydown', { key: 'Enter' })
    await handles(w)[1]!.trigger('keydown', { key: 'ArrowUp' })
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    handles(w)[0]!.element.dispatchEvent(tab)
    await w.vm.$nextTick()
    expect(tab.defaultPrevented).toBe(false)
    expect(live(w)).toBe('Lễ Giáng Sinh dropped at position 1 of 3.')
    expect(w.emitted('change')).toHaveLength(1)
    expect(w.emitted('change')![0]![0]).toMatchObject({ from: 1, to: 0 })
  })

  it('a drop where the item started emits nothing', async () => {
    const w = mountIt()
    await handles(w)[0]!.trigger('keydown', { key: ' ' })
    await handles(w)[0]!.trigger('keydown', { key: ' ' })
    expect(live(w)).toBe('Mass times dropped at position 1 of 3.')
    expect(w.emitted('change')).toBeUndefined()
  })

  it('ignores the keys of the arrows while nothing is held, and everything when disabled', async () => {
    const w = mountIt()
    await handles(w)[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(order(w)).toEqual(['a', 'b', 'c'])
    const off = mountIt({ disabled: true })
    expect(handles(off)[0]!.attributes('disabled')).toBeDefined()
  })

  it('follows a new modelValue from the page when nothing is held', async () => {
    const w = mountIt()
    await w.setProps({ modelValue: [ITEMS[2]!, ITEMS[0]!] })
    expect(order(w)).toEqual(['c', 'a'])
  })

  it('matches its contract', () => {
    expectContract(ISortableList, 'sortable-list')
  })

  const press = async (w: ReturnType<typeof mountIt>, i: number) => {
    await handles(w)[i]!.trigger('pointerdown', { button: 0, pointerId: 1, clientY: 0, pointerType: 'touch' })
    document.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 1 }))
    await handles(w)[i]!.trigger('click')
  }

  it('one press picks up and a press on another handle moves it there', async () => {
    const w = mountIt()
    await press(w, 0)
    expect(handles(w)[0]!.attributes('aria-pressed')).toBe('true')
    expect(live(w)).toBe('Mass times picked up, position 1 of 3.')
    await press(w, 2)
    expect(order(w)).toEqual(['b', 'c', 'a'])
    expect(live(w)).toBe('Mass times dropped at position 3 of 3.')
    expect(w.emitted('change')![0]![0]).toMatchObject({ from: 0, to: 2 })
  })

  it('a pointer press never throws away a move made from the keyboard', async () => {
    const w = mountIt()
    await handles(w)[0]!.trigger('keydown', { key: ' ' })
    await handles(w)[0]!.trigger('keydown', { key: 'ArrowDown' })
    await press(w, 1)
    expect(order(w)).toEqual(['b', 'a', 'c'])
    expect(w.emitted('change')![0]![0]).toMatchObject({ from: 0, to: 1 })
  })

  it('does not call every row held when the key field is missing, and repeats an announcement', async () => {
    const w = mountIt({ itemKey: 'missing' })
    expect(handles(w).map((h) => h.attributes('aria-pressed'))).toEqual(['false', 'false', 'false'])
    const other = mountIt()
    await handles(other)[0]!.trigger('keydown', { key: ' ' })
    const region = other.get('[data-part="live"]').element
    await handles(other)[0]!.trigger('keydown', { key: 'ArrowUp' })
    const first = region.textContent
    await handles(other)[0]!.trigger('keydown', { key: 'ArrowUp' })
    expect(region.textContent).not.toBe(first)
  })
})

describe('ISortableList help and scrolling', () => {
  it('shows a hint only while an item is held', async () => {
    const w = mountIt()
    expect(w.find('[data-part="hint"]').exists()).toBe(false)
    await handles(w)[0]!.trigger('keydown', { key: ' ' })
    expect(w.get('[data-part="hint"]').text()).toContain('another handle')
  })

  it('scrolls the page while an item is dragged near the bottom edge', async () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => {})
    const w = mountIt()
    const page = document.documentElement
    page.scrollTop = 0
    await handles(w)[0]!.trigger('pointerdown', { button: 0, pointerId: 1, clientY: 100, pointerType: 'touch' })
    document.dispatchEvent(Object.assign(new Event('pointermove'), { pointerId: 1, clientY: window.innerHeight - 4 }))
    frames.at(-1)!(0)
    expect(page.scrollTop).toBeGreaterThan(0)
    document.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 1 }))
    vi.unstubAllGlobals()
  })
})
