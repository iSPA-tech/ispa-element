import { afterEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = `
<div data-state="display" data-labels='{"required":"This field cannot be empty","saving":"Saving…"}'
  x-data='ispaEditableText({ value: "Spring campaign", required: true, placeholder: "Untitled" })'
  x-bind:data-state="state" x-bind:aria-busy="state === 'saving' ? 'true' : null" x-on:keydown.escape.stop="cancel()">
  <div data-part="display" x-bind:hidden="state !== 'display'">
    <span data-part="text" x-bind:data-empty="empty" x-text="shown">Spring campaign</span>
    <button type="button" data-part="edit" x-ref="pencil" x-on:click="start()">Edit</button>
  </div>
  <div data-part="editor" hidden x-bind:hidden="state === 'display'">
    <input type="text" data-part="input" x-ref="field" x-model="draft" x-bind:readonly="state === 'saving'" x-bind:aria-invalid="error ? 'true' : null"
      x-on:keydown.enter.prevent="commit()" x-on:focusout="onFocusout($event)" />
    <button type="button" data-part="save" x-bind:aria-disabled="state === 'saving' ? 'true' : null" x-on:mousedown.prevent x-on:click="commit()">Save</button>
    <button type="button" data-part="cancel" x-bind:aria-disabled="state === 'saving' ? 'true' : null" x-on:mousedown.prevent x-on:click="cancel()">Cancel</button>
  </div>
  <p data-part="error" role="alert" hidden x-bind:hidden="! error || state !== 'editing'" x-text="error"></p>
  <span data-part="saving" role="status" x-text="status"></span>
</div>`

const q = <T extends HTMLElement>(host: HTMLElement, part: string) => host.querySelector<T>(`[data-part="${part}"]`)!
const root = (host: HTMLElement) => host.firstElementChild as HTMLElement
const open = async (host: HTMLElement, text?: string) => {
  q(host, 'edit').click()
  await flush()
  const input = q<HTMLInputElement>(host, 'input')
  if (text !== undefined) {
    input.value = text
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
  }
  return input
}
const enter = async (input: HTMLInputElement) => {
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
  await flush()
}
const keyEscape = async (el: HTMLElement) => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flush()
}

describe('ispaEditableText', () => {
  it('opens the field with the text, the focus in it', async () => {
    const host = await mount(html)
    const input = await open(host)
    expect(root(host).getAttribute('data-state')).toBe('editing')
    expect(input.value).toBe('Spring campaign')
    expect(document.activeElement).toBe(input)
    expect(q(host, 'display').hidden).toBe(true)
    expect(q(host, 'editor').hidden).toBe(false)
  })

  it('Enter with no handler on the page takes the text at once, raises change and returns the focus', async () => {
    const host = await mount(html)
    const change = vi.fn()
    root(host).addEventListener('ispa-editable-text-change', (e) => change((e as CustomEvent).detail))
    const input = await open(host, '  Summer campaign ')
    await enter(input)
    expect(change).toHaveBeenCalledWith({ value: 'Summer campaign' })
    expect(root(host).getAttribute('data-state')).toBe('display')
    expect(q(host, 'text').textContent).toBe('Summer campaign')
    expect(document.activeElement).toBe(q(host, 'edit'))
  })

  it('an unchanged text closes without a save event', async () => {
    const host = await mount(html)
    const save = vi.fn()
    root(host).addEventListener('ispa-editable-text-save', save)
    const input = await open(host, 'Spring campaign ')
    await enter(input)
    expect(save).not.toHaveBeenCalled()
    expect(root(host).getAttribute('data-state')).toBe('display')
  })

  it('an empty text stays open with the message', async () => {
    const host = await mount(html)
    const input = await open(host, '   ')
    await enter(input)
    expect(root(host).getAttribute('data-state')).toBe('editing')
    expect(q(host, 'error').hidden).toBe(false)
    expect(q(host, 'error').textContent).toBe('This field cannot be empty')
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  it('Escape cancels from the field and from the buttons, and the focus goes to the pencil', async () => {
    const host = await mount(html)
    const cancel = vi.fn()
    root(host).addEventListener('ispa-editable-text-cancel', cancel)
    const input = await open(host, 'Changed')
    await keyEscape(input)
    expect(cancel).toHaveBeenCalledTimes(1)
    expect(q(host, 'text').textContent).toBe('Spring campaign')
    expect(document.activeElement).toBe(q(host, 'edit'))
    await open(host, 'Again')
    await keyEscape(q(host, 'cancel'))
    expect(cancel).toHaveBeenCalledTimes(2)
  })

  it('a handler that prevents the default is waited for: saving until done()', async () => {
    const host = await mount(html)
    let done: (error?: string) => void = () => {}
    root(host).addEventListener('ispa-editable-text-save', (e) => {
      e.preventDefault()
      done = (e as CustomEvent).detail.done
    })
    const input = await open(host, 'Slow save')
    await enter(input)
    expect(root(host).getAttribute('data-state')).toBe('saving')
    expect(root(host).getAttribute('aria-busy')).toBe('true')
    expect(input.readOnly).toBe(true)
    expect(q(host, 'save').getAttribute('aria-disabled')).toBe('true')
    expect(q(host, 'saving').textContent).toBe('Saving…')
    q(host, 'cancel').click()
    await flush()
    expect(root(host).getAttribute('data-state')).toBe('saving')
    done()
    await flush()
    expect(root(host).getAttribute('data-state')).toBe('display')
    expect(q(host, 'text').textContent).toBe('Slow save')
    expect(document.activeElement).toBe(q(host, 'edit'))
  })

  it('a failed save keeps the field open with the typed text and the message', async () => {
    const host = await mount(html)
    root(host).addEventListener('ispa-editable-text-save', (e) => {
      e.preventDefault()
      ;(e as CustomEvent).detail.done('The name is already taken')
    })
    const input = await open(host, 'Typed text')
    await enter(input)
    expect(root(host).getAttribute('data-state')).toBe('editing')
    expect(input.value).toBe('Typed text')
    expect(q(host, 'error').hidden).toBe(false)
    expect(q(host, 'error').textContent).toBe('The name is already taken')
    expect(input.readOnly).toBe(false)
    expect(document.activeElement).toBe(input)
    expect(q(host, 'text').textContent).toBe('Spring campaign')
  })

  it('a done() called inside the handler without preventDefault does not take the text twice', async () => {
    const host = await mount(html)
    const change = vi.fn()
    root(host).addEventListener('ispa-editable-text-change', change)
    root(host).addEventListener('ispa-editable-text-save', (e) => (e as CustomEvent).detail.done())
    const input = await open(host, 'Once')
    await enter(input)
    expect(change).toHaveBeenCalledTimes(1)
  })

  it('leaving the field saves a changed text, but moving to its own buttons does not', async () => {
    const host = await mount(html)
    const change = vi.fn()
    root(host).addEventListener('ispa-editable-text-change', change)
    const input = await open(host, 'Blur save')
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: q(host, 'cancel') }))
    await flush()
    expect(change).not.toHaveBeenCalled()
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }))
    await flush()
    expect(change).toHaveBeenCalledWith(expect.objectContaining({ detail: { value: 'Blur save' } }))
  })

  it('shows the placeholder, muted, for an empty text', async () => {
    const host = await mount(html.replace('value: "Spring campaign"', 'value: ""'))
    expect(q(host, 'text').textContent).toBe('Untitled')
    expect(q(host, 'text').getAttribute('data-empty')).toBe('true')
  })
})
