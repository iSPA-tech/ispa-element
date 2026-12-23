import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import IDropdown from '../src/components/i-dropdown.vue'
import IMenu from '../src/components/i-menu.vue'
import IMenuDivider from '../src/components/i-menu-divider.vue'
import IMenuItem from '../src/components/i-menu-item.vue'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountView(template: string, setup: () => Record<string, unknown> = () => ({})) {
  const w = mount({ components: { IDropdown, IMenu, IMenuItem, IMenuDivider }, setup, template }, { attachTo: document.body })
  wrappers.push(w)
  return w
}
const items = () => [...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')]
const focusedKey = () => (document.activeElement as HTMLElement | null)?.dataset.key
const root = () => document.body.querySelector<HTMLElement>('[role="menu"]')!
const press = async (el: Element, key: string, init: KeyboardEventInit = {}) => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
  await flushPromises()
}
const MENU = `<IMenu @click="onClick">
  <IMenuItem key="edit">Edit</IMenuItem>
  <IMenuItem key="copy" disabled>Copy</IMenuItem>
  <IMenuDivider />
  <IMenuItem key="export">Export</IMenuItem>
  <IMenuItem key="remove" danger>Delete</IMenuItem>
</IMenu>`
const dropdown = (attrs = `:trigger="['click']"`) => `<IDropdown ${attrs} @open-change="onOpen"><button type="button" id="t">Actions</button><template #overlay>${MENU}</template></IDropdown>`
const panel = () => document.body.querySelector<HTMLElement>('.i-dropdown')

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('IMenu', () => {
  it('items without a key work with the keyboard and report item_<position>, dividers counted', async () => {
    const onClick = vi.fn()
    const more = ref(false)
    mountView(`<IMenu @click="onClick"><IMenuItem v-if="more">Zero</IMenuItem><IMenuItem>One</IMenuItem><IMenuDivider /><IMenuItem>Two</IMenuItem></IMenu>`, () => ({ onClick, more }))
    await flushPromises()
    expect(items().map((i) => i.dataset.key)).toEqual(['item_0', 'item_2'])
    root().focus()
    await press(root(), 'ArrowDown')
    await press(document.activeElement!, 'ArrowDown')
    expect(document.activeElement!.textContent).toBe('Two')
    expect(items().map((i) => i.tabIndex)).toEqual([-1, 0])
    await press(document.activeElement!, 'Enter')
    expect(onClick.mock.calls[0]![0]).toMatchObject({ key: 'item_2', keyPath: ['item_2'] })
    // Vue itself gives an element with `v-if` a key.
    more.value = true
    await flushPromises()
    expect(items().map((i) => i.dataset.key)).toEqual(['0', 'item_1', 'item_3'])
  })

  it('menu arrow keys and type-ahead', async () => {
    mountView(MENU, () => ({ onClick: vi.fn() }))
    await flushPromises()
    expect(root().getAttribute('aria-orientation')).toBe('vertical')
    expect(items().map((i) => i.dataset.key)).toEqual(['edit', 'copy', 'export', 'remove'])
    root().focus()
    await press(root(), 'ArrowDown')
    expect(focusedKey()).toBe('edit')
    // The disabled item is skipped, and the divider is not an item.
    await press(document.activeElement!, 'ArrowDown')
    expect(focusedKey()).toBe('export')
    await press(document.activeElement!, 'ArrowUp')
    expect(focusedKey()).toBe('edit')
    await press(document.activeElement!, 'End')
    expect(focusedKey()).toBe('remove')
    await press(document.activeElement!, 'Home')
    expect(focusedKey()).toBe('edit')
    // Type-ahead jumps to the item whose text starts with the letters.
    await press(document.activeElement!, 'd')
    expect(focusedKey()).toBe('remove')
    // A pause of more than half a second starts a new search: "ex" finds Export.
    await new Promise((r) => setTimeout(r, 520))
    await press(document.activeElement!, 'e')
    await press(document.activeElement!, 'x')
    expect(focusedKey()).toBe('export')
  })

  it('click payload has key, keyPath and domEvent, and Enter and Space activate', async () => {
    const onClick = vi.fn()
    const onItem = vi.fn()
    mountView(`<IMenu @click="onClick"><IMenuItem key="a" @click="onItem">A</IMenuItem><IMenuItem key="b">B</IMenuItem><IMenuItem key="c" disabled>C</IMenuItem></IMenu>`, () => ({ onClick, onItem }))
    items()[0]!.click()
    expect(onClick).toHaveBeenCalledOnce()
    const payload = onClick.mock.calls[0]![0]
    expect(Object.keys(payload).sort()).toEqual(['domEvent', 'key', 'keyPath'])
    expect(payload.key).toBe('a')
    expect(payload.keyPath).toEqual(['a'])
    expect(payload.domEvent).toBeInstanceOf(MouseEvent)
    // The item's own listener gets the same payload.
    expect(onItem.mock.calls[0]![0].key).toBe('a')
    items()[1]!.focus()
    await press(items()[1]!, 'Enter')
    expect(onClick.mock.calls[1]![0].key).toBe('b')
    await press(items()[1]!, ' ')
    expect(onClick.mock.calls[2]![0].key).toBe('b')
    // A disabled item gives no click.
    items()[2]!.click()
    expect(onClick).toHaveBeenCalledTimes(3)
  })

  it('Enter on an item is consumed, so its key press cannot click the trigger the focus returns to', async () => {
    mountView(`<IMenu><IMenuItem key="a">A</IMenuItem></IMenu>`)
    items()[0]!.focus()
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    items()[0]!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })

  it('selectable menu keeps selectedKeys and selectable=false does not', async () => {
    const keys = ref<string[]>(['b'])
    const onSelect = vi.fn()
    mountView(`<IMenu v-model:selected-keys="keys" @select="onSelect"><IMenuItem key="a">A</IMenuItem><IMenuItem key="b">B</IMenuItem></IMenu>`, () => ({ keys, onSelect }))
    expect(items()[1]!.getAttribute('aria-current')).toBe('true')
    items()[0]!.click()
    await flushPromises()
    expect(keys.value).toEqual(['a'])
    expect(onSelect).toHaveBeenCalledOnce()
    const other = ref<string[]>([])
    mountView(`<IMenu :selectable="false" v-model:selected-keys="other"><IMenuItem key="a">A</IMenuItem></IMenu>`, () => ({ other }))
    document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')[1]!.click()
    expect(other.value).toEqual([])
  })

  it('menu items follow v-for and v-if', async () => {
    const list = ref(['a', 'b'])
    mountView(`<IMenu><IMenuItem v-for="k in list" :key="k">{{ k }}</IMenuItem></IMenu>`, () => ({ list }))
    expect(items().map((i) => i.dataset.key)).toEqual(['a', 'b'])
    list.value = ['a', 'b', 'c']
    await flushPromises()
    expect(items().map((i) => i.dataset.key)).toEqual(['a', 'b', 'c'])
  })

  it('standalone items carry the dropdown item look; danger and disabled', () => {
    mountView(MENU, () => ({ onClick: vi.fn() }))
    const [edit, copy, , remove] = items()
    for (const c of ['px-3', 'py-[5px]', 'leading-[22px]', 'rounded', 'text-sm']) expect(edit!.className, c).toContain(c)
    expect(remove!.className).toContain('text-danger')
    expect(copy!.getAttribute('aria-disabled')).toBe('true')
    expect(copy!.className).toContain('cursor-not-allowed')
  })

  it('matches the menu contracts', () => {
    expectContract(IMenu, 'menu')
    expectContract(IMenuItem, 'menu-item')
    expectContract(IMenuDivider, 'menu-divider')
  })
})

describe('IDropdown', () => {
  it('dropdown closes on outside click and Esc', async () => {
    const onOpen = vi.fn()
    const w = mountView(dropdown(), () => ({ onClick: vi.fn(), onOpen }))
    const trigger = w.get('#t')
    expect(trigger.attributes('aria-haspopup')).toBe('menu')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    // No element is added around the trigger.
    expect(trigger.element.parentElement!.hasAttribute('data-v-app')).toBe(true)
    await trigger.trigger('click')
    await flushPromises()
    expect(panel()).not.toBeNull()
    expect(trigger.attributes('aria-expanded')).toBe('true')
    // A mouse click keeps the focus on the trigger.
    ;(trigger.element as HTMLElement).focus()
    expect(document.activeElement).toBe(trigger.element)

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(panel()).toBeNull()

    await trigger.trigger('click')
    await flushPromises()
    items()[0]!.focus()
    await press(document.activeElement!, 'Escape')
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(trigger.element)
    expect(onOpen.mock.calls.map((c) => c[0])).toEqual([true, false, true, false])
  })

  it('a pointer press inside the panel does not close it', async () => {
    const w = mountView(dropdown(), () => ({ onClick: vi.fn(), onOpen: vi.fn() }))
    await w.get('#t').trigger('click')
    await flushPromises()
    items()[0]!.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(panel()).not.toBeNull()
  })

  it('keyboard open focuses the first enabled item; ArrowDown while open moves into the menu', async () => {
    const w = mountView(dropdown(), () => ({ onClick: vi.fn(), onOpen: vi.fn() }))
    const trigger = w.get('#t').element as HTMLElement
    trigger.focus()
    await press(trigger, 'Enter')
    await flushPromises()
    expect(focusedKey()).toBe('edit')
    // Back on the trigger, open: ArrowDown moves into the menu.
    trigger.focus()
    expect(document.activeElement).toBe(trigger)
    await press(trigger, 'ArrowDown')
    expect(focusedKey()).toBe('edit')
    await press(document.activeElement!, 'Tab')
    expect(panel()).toBeNull()
    await press(trigger, ' ')
    await flushPromises()
    expect(focusedKey()).toBe('edit')
    await press(document.activeElement!, 'Escape')
    await press(trigger, 'ArrowDown')
    await flushPromises()
    expect(panel()).not.toBeNull()
    expect(focusedKey()).toBe('edit')
  })

  it('a menu item click closes the dropdown even when the handler throws', async () => {
    const onClick = vi.fn(() => {
      throw new Error('boom')
    })
    const w = mountView(dropdown(), () => ({ onClick, onOpen: vi.fn() }))
    await w.get('#t').trigger('click')
    await flushPromises()
    // The throw is reported on the window, as for any listener that throws; it does not stop the close.
    const reported = vi.fn((e: ErrorEvent) => e.preventDefault())
    window.addEventListener('error', reported)
    items()[2]!.click()
    await flushPromises()
    window.removeEventListener('error', reported)
    expect(reported).toHaveBeenCalledOnce()
    expect(onClick).toHaveBeenCalledOnce()
    expect(panel()).toBeNull()
  })

  it('a disabled item does not close the dropdown', async () => {
    const w = mountView(dropdown(), () => ({ onClick: vi.fn(), onOpen: vi.fn() }))
    await w.get('#t').trigger('click')
    await flushPromises()
    items()[1]!.click()
    await flushPromises()
    expect(panel()).not.toBeNull()
  })

  it('dropdown hover opens after 0.15s and closes after 0.1s, and stays open on the panel', async () => {
    vi.useFakeTimers()
    const w = mountView(dropdown(''), () => ({ onClick: vi.fn(), onOpen: vi.fn() }))
    const trigger = w.get('#t')
    await trigger.trigger('mouseenter')
    vi.advanceTimersByTime(149)
    await flushPromises()
    expect(panel()).toBeNull()
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(panel()).not.toBeNull()
    // From the trigger to the panel: no close.
    await trigger.trigger('mouseleave')
    vi.advanceTimersByTime(50)
    panel()!.dispatchEvent(new MouseEvent('mouseenter'))
    vi.advanceTimersByTime(500)
    await flushPromises()
    expect(panel()).not.toBeNull()
    panel()!.dispatchEvent(new MouseEvent('mouseleave'))
    vi.advanceTimersByTime(99)
    await flushPromises()
    expect(panel()).not.toBeNull()
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(panel()).toBeNull()
  })

  it('click-only trigger does not open on hover; a string trigger works; disabled opens nothing', async () => {
    vi.useFakeTimers()
    const w = mountView(dropdown(`trigger="click"`), () => ({ onClick: vi.fn(), onOpen: vi.fn() }))
    await w.get('#t').trigger('mouseenter')
    vi.advanceTimersByTime(1000)
    await flushPromises()
    expect(panel()).toBeNull()
    await w.get('#t').trigger('click')
    await flushPromises()
    expect(panel()).not.toBeNull()
    document.body.innerHTML = ''
    const d = mountView(dropdown(`:trigger="['click']" disabled`), () => ({ onClick: vi.fn(), onOpen: vi.fn() }))
    await d.get('#t').trigger('click')
    await flushPromises()
    expect(panel()).toBeNull()
  })

  it('contextmenu opens at the pointer', async () => {
    const w = mountView(dropdown(`:trigger="['contextmenu']"`), () => ({ onClick: vi.fn(), onOpen: vi.fn() }))
    await w.get('#t').trigger('contextmenu', { clientX: 40, clientY: 50 })
    await flushPromises()
    expect(panel()).not.toBeNull()
  })

  it('v-model controls the open state', async () => {
    const open = ref(false)
    const w = mountView(`<IDropdown v-model="open" :trigger="['click']"><button type="button" id="t">A</button><template #overlay>${MENU}</template></IDropdown>`, () => ({ open, onClick: vi.fn() }))
    expect(panel()).toBeNull()
    open.value = true
    await flushPromises()
    expect(panel()).not.toBeNull()
    await w.get('#t').trigger('click')
    await flushPromises()
    expect(open.value).toBe(false)
  })

  it('menu in a dropdown has the dropdown look and is not selectable', async () => {
    const w = mountView(dropdown(), () => ({ onClick: vi.fn(), onOpen: vi.fn() }))
    await w.get('#t').trigger('click')
    await flushPromises()
    for (const c of ['p-1', 'rounded-lg', 'shadow-lg', 'bg-surface']) expect(root().className, c).toContain(c)
    items()[0]!.click()
    await flushPromises()
    expect(document.body.querySelector('[aria-current="true"]')).toBeNull()
  })

  it('the panel opens inside an open dialog so the top layer does not hide it', async () => {
    const dialog = document.createElement('dialog')
    dialog.setAttribute('open', '')
    document.body.appendChild(dialog)
    const w = mount(
      { components: { IDropdown, IMenu, IMenuItem }, template: `<IDropdown :trigger="['click']"><button type="button" id="t">A</button><template #overlay><IMenu><IMenuItem key="a">A</IMenuItem></IMenu></template></IDropdown>` },
      { attachTo: dialog },
    )
    wrappers.push(w)
    await w.get('#t').trigger('click')
    await flushPromises()
    expect(dialog.querySelector('.i-dropdown')).not.toBeNull()
  })

  it('matches the dropdown contract', () => expectContract(IDropdown, 'dropdown'))
})
