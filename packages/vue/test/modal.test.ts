import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { ISPA_ELEMENT_CONFIG, defaultConfig } from '../src/config.ts'
import IButton from '../src/components/i-button.vue'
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
function mountModal(template: string, setup: () => Record<string, unknown> = () => ({}), t?: (key: string, fallback: string) => string) {
  const w = mount(
    { components: { IModal, IButton }, setup, template },
    { attachTo: document.body, global: { provide: { [ISPA_ELEMENT_CONFIG as symbol]: { ...defaultConfig, ...(t ? { t } : {}) } } } },
  )
  wrappers.push(w)
  return w
}
const dialogs = () => [...document.body.querySelectorAll<HTMLDialogElement>('dialog.i-modal')]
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

/** Record every style write as [name, value, priority]. */
function spyOnSetProperty() {
  const calls: Array<[string, string, string]> = []
  const original = CSSStyleDeclaration.prototype.setProperty
  vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty').mockImplementation(function (this: CSSStyleDeclaration, name: string, value: string | null, priority?: string) {
    calls.push([name, String(value), priority ?? ''])
    return original.call(this, name, value, priority)
  })
  return calls
}

describe('IModal', () => {
  it('matches its contract', () => {
    expectContract(IModal, 'modal')
  })

  it('renders nothing until it opens, then a native modal dialog', async () => {
    const open = ref(false)
    mountModal(`<IModal v-model="open" title="Rename"><p id="inside">Hello</p></IModal>`, () => ({ open }))
    expect(dialogs()).toHaveLength(0)
    open.value = true
    await flushPromises()
    expect(isOpen()).toBe(true)
    expect(part('title')!.textContent).toBe('Rename')
    expect(dialog().getAttribute('aria-labelledby')).toBe(part('title')!.id)
    expect(part('body')!.querySelector('#inside')).not.toBeNull()
    open.value = false
    await flushPromises()
    expect(isOpen()).toBe(false)
  })

  it('Esc and mask close unless disabled', async () => {
    const open = ref(true)
    const onCancel = vi.fn()
    mountModal(`<IModal v-model="open" title="T" @cancel="onCancel"><button id="b">x</button></IModal>`, () => ({ open, onCancel }))
    await flushPromises()
    // Escape arrives as the dialog's cancel event; the browser's own close is always prevented.
    const esc = cancelEvent()
    dialog().dispatchEvent(esc)
    expect(esc.defaultPrevented).toBe(true)
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(open.value).toBe(false)
    await flushPromises()
    expect(isOpen()).toBe(false)

    // The dark area closes it too.
    open.value = true
    await flushPromises()
    clickMask(dialog())
    await flushPromises()
    expect(onCancel).toHaveBeenCalledTimes(2)
    expect(open.value).toBe(false)

    // A click inside the panel does not.
    open.value = true
    await flushPromises()
    clickMask(document.getElementById('b')!)
    expect(open.value).toBe(true)
    // A drag that starts inside and ends on the dark area (the click lands on the dialog) does not either.
    document.getElementById('b')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    dialog().dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(open.value).toBe(true)
  })

  it('keyboard false and maskClosable false keep it open', async () => {
    const open = ref(true)
    const onCancel = vi.fn()
    mountModal(`<IModal v-model="open" title="T" :keyboard="false" :mask-closable="false" @cancel="onCancel">x</IModal>`, () => ({ open, onCancel }))
    await flushPromises()
    const esc = cancelEvent()
    dialog().dispatchEvent(esc)
    // Still prevented: the browser must not close it behind the page's back.
    expect(esc.defaultPrevented).toBe(true)
    clickMask(dialog())
    expect(onCancel).not.toHaveBeenCalled()
    expect(open.value).toBe(true)
    expect(isOpen()).toBe(true)
  })

  it('focus returns to opener', async () => {
    const open = ref(false)
    mountModal(`<button id="opener" @click="open = true">Open</button><IModal v-model="open" title="T"><input id="field" /></IModal>`, () => ({ open }))
    const opener = document.getElementById('opener') as HTMLButtonElement
    opener.focus()
    expect(document.activeElement).toBe(opener)
    opener.click()
    await flushPromises()
    // The browser moves the focus into the dialog on showModal; here something else takes it.
    document.getElementById('field')!.focus()
    expect(document.activeElement).not.toBe(opener)
    open.value = false
    await flushPromises()
    expect(document.activeElement).toBe(opener)
  })

  it('destroyOnClose unmounts body', async () => {
    const open = ref(true)
    const mounted = vi.fn()
    const Probe = { setup: () => (mounted(), () => null) }
    const w = mount(
      { components: { IModal, Probe }, setup: () => ({ open }), template: `<IModal v-model="open" title="T" destroy-on-close><Probe /><p id="kept">body</p></IModal>` },
      { attachTo: document.body },
    )
    wrappers.push(w)
    await flushPromises()
    expect(document.getElementById('kept')).not.toBeNull()
    open.value = false
    await flushPromises()
    expect(document.getElementById('kept')).toBeNull()
    expect(part('body')).toBeNull()
    // It is built again on the next open.
    open.value = true
    await flushPromises()
    expect(document.getElementById('kept')).not.toBeNull()
    expect(mounted).toHaveBeenCalledTimes(2)
  })

  it('keeps the body after close without destroyOnClose', async () => {
    const open = ref(true)
    mountModal(`<IModal v-model="open" title="T"><p id="kept">body</p></IModal>`, () => ({ open }))
    await flushPromises()
    open.value = false
    await flushPromises()
    expect(document.getElementById('kept')).not.toBeNull()
    expect(isOpen()).toBe(false)
  })

  it('nested modal stacks', async () => {
    const outer = ref(true)
    const inner = ref(false)
    mountModal(
      `<IModal v-model="outer" title="Outer"><button id="more" @click="inner = true">More</button>
        <IModal v-model="inner" title="Inner"><p>deep</p></IModal></IModal>`,
      () => ({ outer, inner }),
    )
    await flushPromises()
    document.getElementById('more')!.click()
    await flushPromises()
    // Two dialogs side by side in the body: the browser puts the last one opened on top.
    expect(dialogs()).toHaveLength(2)
    expect(dialogs().every((d) => d.parentElement === document.body)).toBe(true)
    expect(isOpen(0) && isOpen(1)).toBe(true)
    expect(part('title', 1)!.textContent).toBe('Inner')
    // Escape goes to the top dialog only (the browser sends cancel to it).
    dialog(1).dispatchEvent(cancelEvent())
    await flushPromises()
    expect(inner.value).toBe(false)
    expect(outer.value).toBe(true)
    expect(isOpen(0)).toBe(true)
    expect(isOpen(1)).toBe(false)
  })

  it('body scroll is not locked twice when nested', async () => {
    document.body.style.setProperty('overflow', 'scroll')
    const calls = spyOnSetProperty()
    const outer = ref(true)
    const inner = ref(true)
    mountModal(`<IModal v-model="outer" title="A"><IModal v-model="inner" title="B">x</IModal></IModal>`, () => ({ outer, inner }))
    await flushPromises()
    expect(document.body.style.getPropertyValue('overflow')).toBe('hidden')
    // jsdom drops the priority of some properties from its own readout: the call is checked.
    expect(calls).toContainEqual(['overflow', 'hidden', 'important'])
    expect(calls.filter(([name, value]) => name === 'overflow' && value === 'hidden')).toHaveLength(1)
    inner.value = false
    await flushPromises()
    // One modal is still open: the page stays locked.
    expect(document.body.style.getPropertyValue('overflow')).toBe('hidden')
    outer.value = false
    await flushPromises()
    // The page's own value comes back, not the locked one.
    expect(document.body.style.getPropertyValue('overflow')).toBe('scroll')
  })

  it('width is 520px by default, a number or a string of digits in pixels, another string as it is', async () => {
    const width = ref<number | string | undefined>(undefined)
    mountModal(`<IModal :model-value="true" :width="width" title="T">x</IModal>`, () => ({ width }))
    await flushPromises()
    const panel = () => part('panel')!
    expect(panel().style.getPropertyValue('width')).toBe('520px')
    expect(panel().style.getPropertyPriority('width')).toBe('important')
    width.value = 720
    await flushPromises()
    expect(panel().style.getPropertyValue('width')).toBe('720px')
    // A string of digits is pixels.
    width.value = '640'
    await flushPromises()
    expect(panel().style.getPropertyValue('width')).toBe('640px')
    // A percentage is of the viewport.
    width.value = '75%'
    await flushPromises()
    expect(panel().style.getPropertyValue('width')).toBe('75vw')
    width.value = '100%'
    await flushPromises()
    expect(panel().style.getPropertyValue('width')).toBe('100vw')
    expect(panel().className).toContain('max-w-[calc(100vw-32px)]')
  })

  it('a width class of the page replaces the default width', async () => {
    mountModal(`<IModal :model-value="true" title="T" class="w-200">x</IModal>`)
    await flushPromises()
    expect(part('panel')!.style.getPropertyValue('width')).toBe('')
    expect(part('panel')!.classList.contains('w-200')).toBe(true)
  })

  it('has the default footer: Cancel then OK, 8px apart, right aligned', async () => {
    mountModal(`<IModal :model-value="true" title="T">x</IModal>`)
    await flushPromises()
    const footer = part('footer')!
    expect(footer.className).toContain('justify-end')
    expect(footer.className).toContain('gap-2')
    expect(footer.className).toContain('mt-3')
    const buttons = [...footer.querySelectorAll('button')]
    expect(buttons.map((b) => b.textContent!.trim())).toEqual(['Cancel', 'OK'])
    expect(buttons[0]!.getAttribute('data-part')).toBe('cancel')
    expect(buttons[1]!.getAttribute('data-part')).toBe('ok')
    // Both are the 32px button; OK is the primary one.
    expect(buttons[0]!.className).toContain('h-(--control-h)')
    expect(buttons[1]!.className).toContain('h-(--control-h)')
    expect(buttons[1]!.className).not.toBe(buttons[0]!.className)
  })

  it('footer null or false hides the footer, the slot replaces it', async () => {
    const footer = ref<null | boolean | undefined>(null)
    mountModal(`<IModal :model-value="true" title="T" :footer="footer">x</IModal>`, () => ({ footer }))
    await flushPromises()
    expect(part('footer')).toBeNull()
    footer.value = false
    await flushPromises()
    expect(part('footer')).toBeNull()
    footer.value = undefined
    await flushPromises()
    expect(part('footer')).not.toBeNull()
    reset()
    mountModal(`<IModal :model-value="true" title="T"><template #footer><b id="mine">Mine</b></template>x</IModal>`)
    await flushPromises()
    expect(part('footer')!.querySelector('#mine')).not.toBeNull()
    expect(part('ok')).toBeNull()
  })

  it('okText and cancelText, and the built-in strings come from the plugin', async () => {
    mountModal(`<IModal :model-value="true" title="T" ok-text="Save" cancel-text="Back">x</IModal>`)
    await flushPromises()
    expect(part('ok')!.textContent!.trim()).toBe('Save')
    expect(part('cancel')!.textContent!.trim()).toBe('Back')
    reset()
    const asked: string[] = []
    mountModal(`<IModal :model-value="true" title="T">x</IModal>`, () => ({}), (key, fallback) => (asked.push(key), `[${fallback}]`))
    await flushPromises()
    expect(part('ok', 0)!.textContent!.trim()).toBe('[OK]')
    expect(asked).toEqual(expect.arrayContaining(['ispa.modal.ok', 'ispa.modal.cancel', 'ispa.modal.close']))
  })

  it('emits ok and cancel from the buttons, and does not close by itself on OK', async () => {
    const open = ref(true)
    const onOk = vi.fn()
    const onCancel = vi.fn()
    mountModal(`<IModal v-model="open" title="T" @ok="onOk" @cancel="onCancel">x</IModal>`, () => ({ open, onOk, onCancel }))
    await flushPromises()
    part('ok')!.click()
    expect(onOk).toHaveBeenCalledTimes(1)
    expect(open.value).toBe(true)
    part('cancel')!.click()
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(open.value).toBe(false)
  })

  it('confirmLoading makes OK busy and okButtonProps and okType change it', async () => {
    const loading = ref(true)
    const onOk = vi.fn()
    mountModal(`<IModal :model-value="true" title="T" :confirm-loading="loading" :ok-button-props="{ disabled: false }" @ok="onOk">x</IModal>`, () => ({ loading, onOk }))
    await flushPromises()
    expect(part('ok')!.getAttribute('aria-busy')).toBe('true')
    part('ok')!.click()
    expect(onOk).not.toHaveBeenCalled()
    loading.value = false
    await flushPromises()
    expect(part('ok')!.getAttribute('aria-busy')).not.toBe('true')

    reset()
    mountModal(`<IModal :model-value="true" title="T" :ok-button-props="{ disabled: true }">x</IModal>`)
    await flushPromises()
    expect((part('ok')!) as HTMLButtonElement).toHaveProperty('disabled', true)

    // A destructive OK is filled red, however it is asked for; only okType default stays outlined.
    reset()
    mountModal(`<IModal :model-value="true" title="T">x</IModal>`)
    await flushPromises()
    const primary = part('ok')!.className
    reset()
    mountModal(`<IModal :model-value="true" title="T" ok-type="danger">x</IModal>`)
    await flushPromises()
    const danger = part('ok')!.className
    reset()
    mountModal(`<IModal :model-value="true" title="T" :ok-button-props="{ danger: true }">x</IModal>`)
    await flushPromises()
    expect(part('ok')!.className).toBe(danger)
    expect(danger).toContain('bg-danger ')
    expect(danger).not.toBe(primary)
  })

  it('while confirmLoading, Cancel, X, Escape and the mask close nothing', async () => {
    const onCancel = vi.fn()
    mountModal(`<IModal :model-value="true" title="T" confirm-loading @cancel="onCancel">x</IModal>`, () => ({ onCancel }))
    await flushPromises()
    expect((part('cancel') as HTMLButtonElement).disabled).toBe(true)
    expect((part('close') as HTMLButtonElement).disabled).toBe(true)
    dialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    dialog().dispatchEvent(new Event('cancel', { cancelable: true }))
    dialog().dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('after a failed save every way to close works again, and OK can be pressed again', async () => {
    const loading = ref(true)
    const onCancel = vi.fn()
    const onOk = vi.fn()
    mountModal(`<IModal :model-value="true" title="T" :confirm-loading="loading" @cancel="onCancel" @ok="onOk">x</IModal>`, () => ({ loading, onCancel, onOk }))
    await flushPromises()
    part('ok')!.focus()
    loading.value = false
    await flushPromises()
    expect(document.activeElement).toBe(part('ok'))
    part('ok')!.click()
    expect(onOk).toHaveBeenCalledTimes(1)
    expect((part('cancel') as HTMLButtonElement).disabled).toBe(false)
    expect((part('close') as HTMLButtonElement).disabled).toBe(false)
    const ways = [
      () => part('cancel')!.click(),
      () => part('close')!.click(),
      () => dialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })),
      () => dialog().dispatchEvent(new MouseEvent('click', { bubbles: true })),
    ]
    for (const [index, close] of ways.entries()) {
      close()
      expect(onCancel).toHaveBeenCalledTimes(index + 1)
    }
  })

  it('a name given without a title is the name of the dialog', async () => {
    mountModal(`<IModal :model-value="true" aria-label="Preview">x</IModal>`)
    await flushPromises()
    expect(dialog().getAttribute('aria-label')).toBe('Preview')
    expect(part('panel')!.hasAttribute('aria-label')).toBe(false)
  })

  it('afterClose is emitted after it has closed', async () => {
    const open = ref(true)
    const seen: boolean[] = []
    const onAfterClose = vi.fn(() => seen.push(isOpen()))
    mountModal(`<IModal v-model="open" title="T" @after-close="onAfterClose">x</IModal>`, () => ({ open, onAfterClose }))
    await flushPromises()
    expect(onAfterClose).not.toHaveBeenCalled()
    open.value = false
    await flushPromises()
    expect(onAfterClose).toHaveBeenCalledTimes(1)
    expect(seen).toEqual([false])
  })

  it('has a close button that cancels, unless closable is false', async () => {
    const open = ref(true)
    const onCancel = vi.fn()
    const closable = ref(true)
    mountModal(`<IModal v-model="open" title="T" :closable="closable" @cancel="onCancel">x</IModal>`, () => ({ open, onCancel, closable }))
    await flushPromises()
    const close = part('close')!
    expect(close.getAttribute('aria-label')).toBe('Close')
    // A 32px box at the end edge.
    expect(close.className).toContain('size-8')
    expect(close.className).toContain('end-4')
    close.click()
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(open.value).toBe(false)
    open.value = true
    closable.value = false
    await flushPromises()
    expect(part('close')).toBeNull()
  })

  it('has the old admin footprint: padding, radius, header, top offset, centered', async () => {
    const centered = ref(false)
    mountModal(`<IModal :model-value="true" title="Rename" :centered="centered" wrap-class-name="page-wrap">x</IModal>`, () => ({ centered }))
    await flushPromises()
    expect(part('panel')!.className).toEqual(expect.stringContaining('p-6'))
    expect(part('panel')!.className).toEqual(expect.stringContaining('rounded-xl'))
    expect(part('header')!.className).toContain('mb-2')
    expect(part('title')!.className).toContain('text-base')
    expect(part('title')!.className).toContain('font-semibold')
    expect(part('title')!.className).toContain('leading-normal')
    expect(part('layout')!.className).toContain('pt-[100px]')
    expect(dialog().classList.contains('page-wrap')).toBe(true)
    centered.value = true
    await flushPromises()
    expect(part('layout')!.className).toContain('items-center')
    expect(part('layout')!.className).not.toContain('pt-[100px]')
  })

  it('takes the title from the slot over the prop, and has no header without one', async () => {
    mountModal(`<IModal :model-value="true" title="Prop"><template #title><em id="slot">Slot</em></template>x</IModal>`)
    await flushPromises()
    expect(part('title')!.querySelector('#slot')).not.toBeNull()
    expect(part('title')!.textContent).toBe('Slot')
    reset()
    mountModal(`<IModal :model-value="true">x</IModal>`)
    await flushPromises()
    expect(part('header', 0)).toBeNull()
  })

  it('sets bodyStyle on the body with important', async () => {
    const calls = spyOnSetProperty()
    mountModal(`<IModal :model-value="true" title="T" :body-style="{ maxHeight: '70vh', overflowY: 'auto' }">x</IModal>`)
    await flushPromises()
    const body = part('body')!
    expect(body.style.getPropertyValue('max-height')).toBe('70vh')
    expect(calls).toContainEqual(['max-height', '70vh', 'important'])
    expect(body.style.getPropertyValue('overflow-y')).toBe('auto')
  })

  it('fullscreen fills the viewport: classes, no inline width, a scrolling body', async () => {
    mountModal(`<IModal :model-value="true" title="T" fullscreen>x</IModal>`)
    await flushPromises()
    const panel = part('panel')!
    expect(panel.classList.contains('w-screen')).toBe(true)
    expect(panel.classList.contains('h-full')).toBe(true)
    expect(panel.classList.contains('flex-col')).toBe(true)
    expect(panel.classList.contains('rounded-none')).toBe(true)
    expect(panel.classList.contains('rounded-xl')).toBe(false)
    expect(panel.style.getPropertyValue('width')).toBe('')
    expect(part('layout')!.className).not.toContain('pt-[100px]')
    expect(part('layout')!.className).not.toContain('px-4')
    expect(part('body')!.classList.contains('flex-1')).toBe(true)
    expect(part('body')!.classList.contains('overflow-y-scroll')).toBe(true)
    reset()
    mountModal(`<IModal :model-value="true" title="T">x</IModal>`)
    await flushPromises()
    expect(part('panel')!.classList.contains('w-screen')).toBe(false)
    expect(part('panel')!.style.getPropertyValue('width')).toBe('520px')
  })

  // What the browser does on the second Escape: a `cancel` that cannot be prevented, then `close`.
  const forceClose = () => {
    dialog().dispatchEvent(new Event('cancel'))
    dialog().close()
  }
  const escape = (el: Element = dialog()) => {
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    el.dispatchEvent(event)
    return event
  }

  it('the Escape key is always used up, so the browser never gets to close the dialog', async () => {
    const open = ref(true)
    const keyboard = ref(false)
    const onCancel = vi.fn()
    mountModal(`<IModal v-model="open" :keyboard="keyboard" @cancel="onCancel"><button id="b">x</button></IModal>`, () => ({ open, keyboard, onCancel }))
    await flushPromises()
    expect(escape().defaultPrevented).toBe(true)
    expect(onCancel).not.toHaveBeenCalled()
    keyboard.value = true
    await flushPromises()
    // A panel in the dialog that used the key keeps the dialog open.
    document.getElementById('b')!.addEventListener('keydown', (e) => e.preventDefault(), { once: true })
    escape(document.getElementById('b')!)
    expect(onCancel).not.toHaveBeenCalled()
    escape()
    expect(onCancel).toHaveBeenCalledOnce()
    expect(open.value).toBe(false)
    await flushPromises()
    expect(escape(document.body).defaultPrevented).toBe(false)
  })

  it('a dialog the browser closed is shown again while the page keeps it open, and the page is unlocked at the end', async () => {
    const open = ref(true)
    const afterClose = vi.fn()
    mountModal(`<IModal v-model="open" :keyboard="false" @after-close="afterClose">x</IModal>`, () => ({ open, afterClose }))
    await flushPromises()
    forceClose()
    await flushPromises()
    expect(isOpen()).toBe(true)
    expect(open.value).toBe(true)
    expect(afterClose).not.toHaveBeenCalled()
    open.value = false
    await flushPromises()
    expect(isOpen()).toBe(false)
    expect(afterClose).toHaveBeenCalledOnce()
    expect(document.body.style.overflow).toBe('')
  })

  it('a native close without a cancel (a form with method="dialog") asks the page once and releases the page', async () => {
    const open = ref(true)
    const onCancel = vi.fn()
    const afterClose = vi.fn()
    mountModal(`<IModal v-model="open" @cancel="onCancel" @after-close="afterClose">x</IModal>`, () => ({ open, onCancel, afterClose }))
    await flushPromises()
    dialog().close()
    await flushPromises()
    expect(onCancel).toHaveBeenCalledOnce()
    expect(open.value).toBe(false)
    expect(afterClose).toHaveBeenCalledOnce()
    expect(document.body.style.overflow).toBe('')
  })
})
