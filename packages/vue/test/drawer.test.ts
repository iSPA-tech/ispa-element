import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import IDrawer from '../src/components/i-drawer.vue'
import IModal from '../src/components/i-modal.vue'
import { expectContract } from './contract.ts'

// jsdom has no modal dialogs: the two methods the component calls are stood in for (the component has no fallback).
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
function mountDrawer(template: string, setup: () => Record<string, unknown> = () => ({})) {
  const w = mount({ components: { IDrawer, IModal }, setup, template }, { attachTo: document.body })
  wrappers.push(w)
  return w
}
const dialogs = () => [...document.body.querySelectorAll<HTMLDialogElement>('dialog.i-drawer')]
const dialog = (i = 0) => dialogs()[i]!
const part = (name: string, i = 0) => dialog(i).querySelector<HTMLElement>(`[data-part="${name}"]`)
const isOpen = (i = 0) => dialog(i).hasAttribute('open')
const cancelEvent = () => new Event('cancel', { cancelable: true })
const clickMask = (el: Element) => {
  el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

// Unmount what a test mounted, so the next mount starts with no dialog in the page.
const reset = () => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
}
afterEach(() => {
  reset()
  vi.restoreAllMocks()
})

describe('IDrawer', () => {
  it('matches its contract', () => {
    expectContract(IDrawer, 'drawer')
  })

  it('renders nothing until it opens, then a native modal dialog', async () => {
    const open = ref(false)
    mountDrawer(`<IDrawer v-model="open" title="Edit post"><p id="inside">Hello</p></IDrawer>`, () => ({ open }))
    expect(dialogs()).toHaveLength(0)
    open.value = true
    await flushPromises()
    expect(isOpen()).toBe(true)
    expect(part('title')!.textContent).toBe('Edit post')
    expect(dialog().getAttribute('aria-labelledby')).toBe(part('title')!.id)
    open.value = false
    await flushPromises()
    expect(isOpen()).toBe(false)
  })

  it('Esc and mask close unless disabled, and emit close each time', async () => {
    const open = ref(true)
    const onClose = vi.fn()
    mountDrawer(`<IDrawer v-model="open" title="T" @close="onClose"><button id="b">x</button></IDrawer>`, () => ({ open, onClose }))
    await flushPromises()
    const esc = cancelEvent()
    dialog().dispatchEvent(esc)
    expect(esc.defaultPrevented).toBe(true)
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(open.value).toBe(false)
    open.value = true
    await flushPromises()
    clickMask(dialog())
    expect(onClose).toHaveBeenCalledTimes(2)
    expect(open.value).toBe(false)
    open.value = true
    await flushPromises()
    clickMask(document.getElementById('b')!)
    expect(open.value).toBe(true)
    part('close')!.click()
    expect(onClose).toHaveBeenCalledTimes(3)
    expect(open.value).toBe(false)
  })

  it('keyboard false and maskClosable false keep it open', async () => {
    const open = ref(true)
    const onClose = vi.fn()
    mountDrawer(`<IDrawer v-model="open" title="T" :keyboard="false" :mask-closable="false" @close="onClose">x</IDrawer>`, () => ({ open, onClose }))
    await flushPromises()
    const esc = cancelEvent()
    dialog().dispatchEvent(esc)
    expect(esc.defaultPrevented).toBe(true)
    clickMask(dialog())
    expect(onClose).not.toHaveBeenCalled()
    expect(open.value).toBe(true)
  })

  it('placement classes and sizes', async () => {
    const placement = ref('right')
    const width = ref<number | string | undefined>(undefined)
    const height = ref<number | string | undefined>(undefined)
    mountDrawer(`<IDrawer :model-value="true" title="T" :placement="placement" :width="width" :height="height">x</IDrawer>`, () => ({ placement, width, height }))
    await flushPromises()
    const panel = () => part('panel')!
    const size = (name: string) => panel().style.getPropertyValue(name)
    // right is the default: pinned to the end edge, full height, 378px wide.
    expect(panel().className).toContain('ml-auto')
    expect(panel().className).toContain('h-full')
    expect(size('width')).toBe('378px')
    expect(panel().style.getPropertyPriority('width')).toBe('important')
    expect(size('height')).toBe('')
    width.value = 480
    await flushPromises()
    expect(size('width')).toBe('480px')
    // A string of digits is pixels.
    width.value = '720'
    await flushPromises()
    expect(size('width')).toBe('720px')
    width.value = '40%'
    await flushPromises()
    expect(size('width')).toBe('40%')
    placement.value = 'left'
    await flushPromises()
    expect(panel().className).toContain('mr-auto')
    expect(panel().className).not.toContain('ml-auto')
    placement.value = 'top'
    await flushPromises()
    expect(panel().className).toContain('mb-auto')
    expect(panel().className).toContain('w-full')
    expect(size('height')).toBe('378px')
    expect(size('width')).toBe('')
    height.value = 200
    await flushPromises()
    expect(size('height')).toBe('200px')
    placement.value = 'bottom'
    await flushPromises()
    expect(panel().className).toContain('mt-auto')
    expect(panel().className).toContain('w-full')
  })

  it('has the old admin header, body and footer paddings, with the close button at the end of the header', async () => {
    mountDrawer(`<IDrawer :model-value="true" title="Edit"><template #extra><b id="extra">More</b></template><template #footer><b id="foot">F</b></template>body</IDrawer>`)
    await flushPromises()
    expect(part('header')!.className).toEqual(expect.stringContaining('px-6'))
    expect(part('header')!.className).toEqual(expect.stringContaining('py-4'))
    expect(part('header')!.className).toContain('border-b')
    expect(part('body')!.className).toContain('p-6')
    expect(part('footer')!.className).toContain('px-6')
    expect(part('footer')!.className).toContain('py-3')
    expect(part('footer')!.className).toContain('border-t')
    expect(part('footer')!.querySelector('#foot')).not.toBeNull()
    const header = part('header')!
    const order = [...header.children].map((c) => c.getAttribute('data-part'))
    expect(order).toEqual(['title', 'extra'])
    // Close is last in the DOM, so the first focus goes into the body; it is drawn in the header.
    expect(part('panel')!.lastElementChild).toBe(part('close'))
    expect(part('extra')!.querySelector('#extra')).not.toBeNull()
    expect(part('extra')!.className).toContain('ms-auto')
  })

  it('footer string, no footer, no close button', async () => {
    const closable = ref(false)
    mountDrawer(`<IDrawer :model-value="true" title="T" :closable="closable" footer="Saved">x</IDrawer>`, () => ({ closable }))
    await flushPromises()
    expect(part('close')).toBeNull()
    expect(part('footer')!.textContent).toBe('Saved')
    reset()
    mountDrawer(`<IDrawer :model-value="true" title="T">x</IDrawer>`)
    await flushPromises()
    expect(part('footer', 0)).toBeNull()
    expect(part('close', 0)!.getAttribute('aria-label')).toBe('Close')
  })

  it('destroyOnClose unmounts body', async () => {
    const open = ref(true)
    mountDrawer(`<IDrawer v-model="open" title="T" destroy-on-close><p id="kept">body</p></IDrawer>`, () => ({ open }))
    await flushPromises()
    expect(document.getElementById('kept')).not.toBeNull()
    open.value = false
    await flushPromises()
    expect(document.getElementById('kept')).toBeNull()
    open.value = true
    await flushPromises()
    expect(document.getElementById('kept')).not.toBeNull()
  })

  it('keeps the body after close without destroyOnClose', async () => {
    const open = ref(true)
    mountDrawer(`<IDrawer v-model="open" title="T"><p id="kept">body</p></IDrawer>`, () => ({ open }))
    await flushPromises()
    open.value = false
    await flushPromises()
    expect(document.getElementById('kept')).not.toBeNull()
  })

  it('afterOpenChange is emitted with true after opening and false after closing', async () => {
    const open = ref(false)
    const seen: Array<[boolean, boolean]> = []
    const onAfter = vi.fn((value: boolean) => seen.push([value, dialogs().length ? isOpen() : false]))
    mountDrawer(`<IDrawer v-model="open" title="T" @after-open-change="onAfter">x</IDrawer>`, () => ({ open, onAfter }))
    await flushPromises()
    expect(onAfter).not.toHaveBeenCalled()
    open.value = true
    await flushPromises()
    open.value = false
    await flushPromises()
    expect(seen).toEqual([[true, true], [false, false]])
  })

  it('focus returns to opener', async () => {
    const open = ref(false)
    mountDrawer(`<button id="opener" @click="open = true">Open</button><IDrawer v-model="open" title="T"><input id="field" /></IDrawer>`, () => ({ open }))
    const opener = document.getElementById('opener') as HTMLButtonElement
    opener.focus()
    opener.click()
    await flushPromises()
    document.getElementById('field')!.focus()
    open.value = false
    await flushPromises()
    expect(document.activeElement).toBe(opener)
  })

  it('sets bodyStyle on the body with important', async () => {
    mountDrawer(`<IDrawer :model-value="true" title="T" :body-style="{ paddingBottom: '80px' }">x</IDrawer>`)
    await flushPromises()
    expect(part('body')!.style.getPropertyValue('padding-bottom')).toBe('80px')
    expect(part('body')!.style.getPropertyPriority('padding-bottom')).toBe('important')
  })

  it('a modal opened from a drawer stacks, and the page is locked once for both', async () => {
    document.body.style.setProperty('overflow', 'auto')
    const drawer = ref(true)
    const modal = ref(true)
    mountDrawer(`<IDrawer v-model="drawer" title="D"><IModal v-model="modal" title="M">x</IModal></IDrawer>`, () => ({ drawer, modal }))
    await flushPromises()
    expect(document.body.style.getPropertyValue('overflow')).toBe('hidden')
    modal.value = false
    await flushPromises()
    expect(document.body.style.getPropertyValue('overflow')).toBe('hidden')
    drawer.value = false
    await flushPromises()
    expect(document.body.style.getPropertyValue('overflow')).toBe('auto')
  })

  it('headerStyle, maskStyle and contentWrapperStyle are set with important', async () => {
    const calls: Array<[string, string, string]> = []
    const original = CSSStyleDeclaration.prototype.setProperty
    vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty').mockImplementation(function (this: CSSStyleDeclaration, name: string, value: string | null, priority?: string) {
      calls.push([name, String(value), priority ?? ''])
      return original.call(this, name, value, priority)
    })
    mountDrawer(
      `<IDrawer :model-value="true" title="T" :header-style="{ display: 'none' }" :mask-style="{ backgroundColor: 'red' }" :content-wrapper-style="{ maxWidth: '50vw' }">x</IDrawer>`,
    )
    await flushPromises()
    for (const [el, name, value] of [
      [part('header')!, 'display', 'none'],
      [dialog(), 'background-color', 'red'],
      [part('panel')!, 'max-width', '50vw'],
    ] as const) {
      expect(el.style.getPropertyValue(name)).toBe(value)
      expect(calls).toContainEqual([name, value, 'important'])
    }
  })

  it('rootClassName goes to the dialog root', async () => {
    mountDrawer(`<IDrawer :model-value="true" title="T" root-class-name="page-root">x</IDrawer>`)
    await flushPromises()
    expect(dialog().classList.contains('page-root')).toBe(true)
  })
})
