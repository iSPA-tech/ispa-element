import { mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, nextTick, reactive, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IspaElement } from '../src'

/** An item outside a form. A label must name one control, or, as a group, all of them, and never the wrong one. */
const City = defineComponent({ template: '<div><span>Near</span><i-input class="city" /></div>' })
const Address = defineComponent({ template: '<div><i-input class="street" /><i-input class="town" /></div>' })
const page = (template: string, state: Record<string, unknown> = {}) => ({ components: { City, Address }, setup: () => state, template })
const show = (template: string, state: Record<string, unknown> = {}) => mount(page(template, state), { global: { plugins: [IspaElement] }, attachTo: document.body })

const label = () => document.querySelector<HTMLLabelElement>('label[data-part="label"]')!
const group = () => document.querySelector('[role="group"]')
const inputs = () => [...document.querySelectorAll<HTMLInputElement>('input')]
afterEach(() => void (document.body.innerHTML = ''))

describe('i-form-item outside a form', () => {
  it.each(['i-input', 'i-textarea', 'i-input-number', 'i-select :options="[]"', 'i-date-picker', 'i-time-picker', 'i-auto-complete', 'i-cascader'])('names its one control: %s', async (tag) => {
    const w = show(`<i-form-item label="City"><${tag} /></i-form-item>`)
    await nextTick()
    expect(label().control).toBeInstanceOf(HTMLElement)
    expect(label().control!.closest('[data-part="control"]')).not.toBeNull()
    expect(group()).toBeNull()
    w.unmount()
  })

  it('gives each item an id of its own', async () => {
    const w = show('<i-form-item label="A"><i-input /></i-form-item><i-form-item label="B"><i-input /></i-form-item>')
    await nextTick()
    const [a, b] = inputs().map((input) => input.id)
    expect(a).toBeTruthy()
    expect(b).toBeTruthy()
    expect(a).not.toBe(b)
    expect([...document.querySelectorAll<HTMLLabelElement>('label[data-part="label"]')].map((one) => one.htmlFor)).toEqual([a, b])
    w.unmount()
  })

  it('follows the id the control has, also when it changes, and leaves `htmlFor` as the page wrote it', async () => {
    const id = ref('city')
    const w = show('<i-form-item label="City"><i-input :id="id" /></i-form-item>', { id })
    await nextTick()
    expect([label().htmlFor, inputs()[0]!.id]).toEqual(['city', 'city'])
    id.value = 'town'
    await nextTick()
    await nextTick()
    expect([label().htmlFor, inputs()[0]!.id]).toEqual(['town', 'town'])
    w.unmount()
    const own = show('<i-form-item label="City" html-for="mine"><input id="mine"><i-input /></i-form-item>')
    await nextTick()
    expect(label().htmlFor).toBe('mine')
    expect(inputs()[1]!.id).toBe('')
    own.unmount()
  })

  it('names the control and not the root of one that keeps the id of the page on its root', async () => {
    const w = show('<i-form-item label="Colour"><i-color-input id="colour" /></i-form-item>')
    await nextTick()
    expect(document.getElementById('colour')!.tagName).toBe('DIV')
    expect(label().control!.tagName).toBe('INPUT')
    w.unmount()
  })

  it('names several controls as a group, and none of them alone', async () => {
    const w = show('<i-form-item label="Range"><i-input aria-label="From" /><i-input aria-label="To" /></i-form-item>')
    await nextTick()
    expect(label().hasAttribute('for')).toBe(false)
    expect(group()!.getAttribute('aria-labelledby')).toBe(label().id)
    const ids = inputs().map((input) => input.id).filter(Boolean)
    expect(new Set(ids).size).toBe(ids.length)
    w.unmount()
  })

  it('goes on being right when a control comes and goes', async () => {
    const state = reactive({ first: true, second: false })
    const w = show('<i-form-item label="City"><i-input v-if="first" class="a" /><i-input v-if="second" class="b" /></i-form-item>', { state, first: ref(true), second: ref(false) })
    const vm = w.vm as unknown as { first: boolean; second: boolean }
    await nextTick()
    expect(label().control).toBe(inputs()[0])
    vm.second = true
    await nextTick()
    await nextTick()
    expect(label().control).toBeNull()
    expect(group()).not.toBeNull()
    vm.first = false
    await nextTick()
    await nextTick()
    expect(inputs()).toHaveLength(1)
    expect(label().control).toBe(inputs()[0])
    expect(group()).toBeNull()
    w.unmount()
  })

  it('reaches a control inside a component of the page, and counts two there as a group', async () => {
    const one = show('<i-form-item label="City"><City /></i-form-item>')
    await nextTick()
    expect(label().control).toBe(inputs()[0])
    one.unmount()
    const two = show('<i-form-item label="Address"><Address /></i-form-item>')
    await nextTick()
    expect(label().control).toBeNull()
    expect(group()!.getAttribute('aria-labelledby')).toBe(label().id)
    two.unmount()
  })

  it('gives an item inside an item its own control', async () => {
    const w = show('<i-form-item label="Outer"><i-input class="outer" /><i-form-item label="Inner"><i-input class="inner" /></i-form-item></i-form-item>')
    await nextTick()
    expect([...document.querySelectorAll<HTMLLabelElement>('label[data-part="label"]')].map((one) => one.control)).toEqual(inputs())
    w.unmount()
  })

  it('works for a disabled and a required control', async () => {
    const w = show('<i-form-item label="City" required help="Say where"><i-input disabled /></i-form-item>')
    await nextTick()
    expect(label().control).toBe(inputs()[0])
    expect(inputs()[0]!.disabled).toBe(true)
    expect(inputs()[0]!.getAttribute('aria-required')).toBe('true')
    expect(document.getElementById(inputs()[0]!.getAttribute('aria-describedby')!)!.textContent).toBe('Say where')
    w.unmount()
  })

  it('leaves alone what names itself by the label already, and a control without a label', async () => {
    const w = show('<i-form-item label="Plan"><i-radio-group :options="[\'a\', \'b\']" /></i-form-item>')
    await nextTick()
    expect(label().hasAttribute('for')).toBe(false)
    expect(document.querySelector('[role="radiogroup"]')!.getAttribute('aria-labelledby')).toBe(label().id)
    expect(group()).toBeNull()
    w.unmount()
    const bare = show('<i-form-item><i-input /></i-form-item>')
    await nextTick()
    expect(inputs()[0]!.hasAttribute('id')).toBe(false)
    bare.unmount()
  })

  it('keeps the id of a name, for one control only, and for a native control that the page gave that id', async () => {
    const w = show('<i-form-item label="City" name="city"><i-input /></i-form-item><i-form-item label="Range" name="range"><i-input /><i-input /></i-form-item><i-form-item label="Note" name="note"><input id="form_item_note"></i-form-item>')
    await nextTick()
    const [city, range, note] = [...document.querySelectorAll<HTMLLabelElement>('label[data-part="label"]')]
    expect([city!.htmlFor, range!.hasAttribute('for'), note!.htmlFor]).toEqual(['form_item_city', false, 'form_item_note'])
    expect(inputs().map((input) => input.id)).toEqual(['form_item_city', 'form_item_range', '', 'form_item_note'])
    w.unmount()
  })

  it('changes nothing for an item of a form', async () => {
    const w = show('<i-form :model="{}"><i-form-item label="City"><i-input /></i-form-item><i-form-item label="Range" name="range"><i-input /><i-input /></i-form-item></i-form>')
    await nextTick()
    const [plain, named] = [...document.querySelectorAll<HTMLLabelElement>('label[data-part="label"]')]
    expect([plain!.hasAttribute('for'), named!.htmlFor]).toEqual([false, 'form_item_range'])
    expect(inputs().map((input) => input.id)).toEqual(['', 'form_item_range', 'form_item_range'])
    expect(group()).toBeNull()
    w.unmount()
  })
})

describe('an item outside a form from a server', () => {
  const render = async (template: string) => {
    const make = () => createSSRApp(page(template)).use(IspaElement)
    const html = await renderToString(make())
    const host = Object.assign(document.createElement('div'), { innerHTML: html })
    document.body.append(host)
    const sent = { for: label().getAttribute('for'), ids: inputs().map((input) => input.id) }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const app = make()
    app.mount(host)
    await nextTick()
    const said = [...warn.mock.calls, ...error.mock.calls].flat().map(String).filter((text) => /hydrat/i.test(text))
    vi.restoreAllMocks()
    return { sent, said, app }
  }

  it('is named in the markup of the server, and hydrates with the same id', async () => {
    const { sent, said, app } = await render('<i-form-item label="City"><i-input /></i-form-item>')
    expect(sent.for).toBeTruthy()
    expect(sent.ids).toEqual([sent.for])
    expect(said).toEqual([])
    expect([label().htmlFor, inputs()[0]!.id]).toEqual([sent.for, sent.for])
    app.unmount()
  })

  it('uses the id of the page in the markup of the server', async () => {
    const { sent, app } = await render('<i-form-item label="City"><i-input id="city" /></i-form-item>')
    expect(sent).toEqual({ for: 'city', ids: ['city'] })
    app.unmount()
  })

  it.each([
    ['two controls', '<i-form-item label="Range"><i-input /><i-input /></i-form-item>'],
    ['two controls in an element', '<i-form-item label="Range"><div><i-input /><i-input /></div></i-form-item>'],
    ['a component of the page with two', '<i-form-item label="Address"><Address /></i-form-item>'],
  ])('never names one of several, not even before the page has started: %s', async (_, template) => {
    const { sent, said, app } = await render(template)
    expect(sent.for).toBeNull()
    expect(said).toEqual([])
    expect(label().control).toBeNull()
    expect(group()).not.toBeNull()
    app.unmount()
  })
})
