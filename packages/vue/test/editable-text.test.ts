import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IEditableText, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mounted: Array<{ unmount: () => void }> = []
afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

const mountIt = (props: Record<string, unknown> = {}, listeners: Record<string, unknown> = {}) => {
  const w = mount(IEditableText, { props: { modelValue: 'Spring campaign', label: 'Project name', ...props, ...listeners }, global: { plugins: [IspaElement] }, attachTo: document.body })
  mounted.push(w)
  return w
}
const edit = async (w: ReturnType<typeof mountIt>, text?: string) => {
  await w.get('[data-part="edit"]').trigger('click')
  await nextTick()
  const input = w.get('input')
  if (text !== undefined) await input.setValue(text)
  return input
}

describe('IEditableText', () => {
  it('shows the text and a pencil named after the label', () => {
    const w = mountIt()
    expect(w.attributes('data-state')).toBe('display')
    expect(w.get('[data-part="text"]').text()).toBe('Spring campaign')
    expect(w.get('[data-part="edit"]').attributes('aria-label')).toBe('Edit Project name')
    expect(w.find('input').exists()).toBe(false)
  })

  it('shows the placeholder, muted, while the text is empty, and renders the chosen element', () => {
    const w = mountIt({ modelValue: '', placeholder: 'Untitled', as: 'h2' })
    const text = w.get('[data-part="text"]')
    expect(text.element.tagName).toBe('H2')
    expect(text.text()).toBe('Untitled')
    expect(text.attributes('data-empty')).toBe('true')
    expect(mountIt({ as: 'script' }).get('[data-part="text"]').element.tagName).toBe('SPAN')
  })

  it('opens a field with the text selected and the focus in it', async () => {
    const w = mountIt({ maxlength: 40, placeholder: 'Name' })
    const input = await edit(w)
    expect(w.attributes('data-state')).toBe('editing')
    expect((input.element as HTMLInputElement).value).toBe('Spring campaign')
    expect(input.attributes('aria-label')).toBe('Project name')
    expect(input.attributes('maxlength')).toBe('40')
    expect(document.activeElement).toBe(input.element)
    expect((input.element as HTMLInputElement).selectionEnd).toBe('Spring campaign'.length)
    expect(w.get('[data-part="save"]').attributes('aria-label')).toBe('Save')
    expect(w.get('[data-part="cancel"]').attributes('aria-label')).toBe('Cancel')
  })

  it('Enter saves a changed text: update:modelValue, the new text shown, the focus on the pencil', async () => {
    const w = mountIt()
    const input = await edit(w, '  Summer campaign ')
    await input.trigger('keydown', { key: 'Enter' })
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue')).toEqual([['Summer campaign']])
    expect(w.attributes('data-state')).toBe('display')
    expect(w.get('[data-part="text"]').text()).toBe('Summer campaign')
    expect(document.activeElement).toBe(w.get('[data-part="edit"]').element)
  })

  it('an unchanged text closes without a save', async () => {
    const onSave = vi.fn()
    const w = mountIt({}, { onSave })
    const input = await edit(w, ' Spring campaign ')
    await input.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(onSave).not.toHaveBeenCalled()
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.attributes('data-state')).toBe('display')
  })

  it('an empty text stays open with the message, and an empty text is saved when it is not required', async () => {
    const w = mountIt()
    const input = await edit(w, '   ')
    await input.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(w.attributes('data-state')).toBe('editing')
    const alert = w.get('[role="alert"]')
    expect(alert.text()).toBe('This field cannot be empty')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe(alert.attributes('id'))
    expect(w.emitted('update:modelValue')).toBeUndefined()

    const optional = mountIt({ required: false })
    const field = await edit(optional, '')
    await field.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(optional.emitted('update:modelValue')).toEqual([['']])
  })

  it('Escape closes without saving, fires cancel and returns the focus to the pencil, also from the buttons', async () => {
    const w = mountIt()
    const input = await edit(w, 'Changed')
    await input.trigger('keydown', { key: 'Escape' })
    await nextTick()
    await nextTick()
    expect(w.emitted('cancel')).toHaveLength(1)
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.get('[data-part="text"]').text()).toBe('Spring campaign')
    expect(document.activeElement).toBe(w.get('[data-part="edit"]').element)

    await edit(w, 'Changed again')
    await w.get('[data-part="cancel"]').trigger('keydown', { key: 'Escape' })
    await nextTick()
    expect(w.emitted('cancel')).toHaveLength(2)
  })

  it('the Cancel button cancels; moving the focus to it does not save', async () => {
    const w = mountIt()
    const input = await edit(w, 'Changed')
    const cancel = w.get('[data-part="cancel"]').element as HTMLElement
    cancel.focus()
    await input.trigger('focusout', { relatedTarget: cancel })
    expect(w.emitted('update:modelValue')).toBeUndefined()
    await w.get('[data-part="cancel"]').trigger('click')
    expect(w.emitted('cancel')).toHaveLength(1)
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('the Save button saves', async () => {
    const w = mountIt()
    await edit(w, 'Saved by button')
    await w.get('[data-part="save"]').trigger('click')
    expect(w.emitted('update:modelValue')).toEqual([['Saved by button']])
  })

  it('leaving the field saves a changed text and closes on an unchanged one, without stealing the focus', async () => {
    const changed = mountIt()
    const input = await edit(changed, 'Blur save')
    await input.trigger('focusout', { relatedTarget: null })
    await nextTick()
    expect(changed.emitted('update:modelValue')).toEqual([['Blur save']])
    expect(changed.attributes('data-state')).toBe('display')

    const same = mountIt()
    const field = await edit(same)
    await field.trigger('focusout', { relatedTarget: null })
    await nextTick()
    expect(same.emitted('update:modelValue')).toBeUndefined()
    expect(same.attributes('data-state')).toBe('display')
  })

  it('with a save listener it stays in the saving state until done() is called', async () => {
    let done: (error?: string) => void = () => {}
    const onSave = vi.fn((_value: string, finish: (error?: string) => void) => (done = finish))
    const w = mountIt({}, { onSave })
    const input = await edit(w, 'Slow save')
    await input.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(onSave).toHaveBeenCalledWith('Slow save', expect.any(Function))
    expect(w.attributes('data-state')).toBe('saving')
    expect(w.attributes('aria-busy')).toBe('true')
    expect(w.get('input').attributes('readonly')).toBeDefined()
    expect(w.get('[data-part="save"]').attributes('aria-disabled')).toBe('true')
    expect(w.get('[data-part="saving"]').text()).toBe('Saving…')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    // A second save and a cancel cannot start while it runs.
    await w.get('[data-part="save"]').trigger('click')
    await w.get('[data-part="cancel"]').trigger('click')
    await input.trigger('keydown', { key: 'Escape' })
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(w.emitted('cancel')).toBeUndefined()

    done()
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue')).toEqual([['Slow save']])
    expect(w.attributes('data-state')).toBe('display')
    expect(w.get('[data-part="text"]').text()).toBe('Slow save')
    expect(document.activeElement).toBe(w.get('[data-part="edit"]').element)
  })

  it('a failed save keeps the field open with the typed text and the message, and never reverts', async () => {
    let done: (error?: string) => void = () => {}
    const w = mountIt({}, { onSave: (_value: string, finish: (error?: string) => void) => (done = finish) })
    const input = await edit(w, 'Typed text')
    await input.trigger('keydown', { key: 'Enter' })
    await nextTick()
    done('The name is already taken')
    await nextTick()
    await nextTick()
    expect(w.attributes('data-state')).toBe('editing')
    expect((w.get('input').element as HTMLInputElement).value).toBe('Typed text')
    expect(w.get('[role="alert"]').text()).toBe('The name is already taken')
    expect(w.get('input').attributes('readonly')).toBeUndefined()
    expect(w.get('input').attributes('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(w.get('input').element)
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('a second call of done() is ignored', async () => {
    let done: (error?: string) => void = () => {}
    const w = mountIt({}, { onSave: (_value: string, finish: (error?: string) => void) => (done = finish) })
    const input = await edit(w, 'Once')
    await input.trigger('keydown', { key: 'Enter' })
    await nextTick()
    done()
    done('late error')
    await nextTick()
    await nextTick()
    expect(w.attributes('data-state')).toBe('display')
    expect(w.emitted('update:modelValue')).toEqual([['Once']])
  })

  it('follows the model when the page changes it', async () => {
    const w = mountIt()
    await w.setProps({ modelValue: 'From the server' })
    expect(w.get('[data-part="text"]').text()).toBe('From the server')
  })

  it('matches its contract', () => {
    expectContract(IEditableText, 'editable-text')
  })
})

describe('IEditableText: keys it does not use', () => {
  it('lets Escape through when nothing is being edited, and ignores Enter during composition', async () => {
    const w = mount(IEditableText, { props: { modelValue: 'a', label: 'Title' }, attachTo: document.body, global: { plugins: [IspaElement] } })
    const seen = vi.fn()
    document.addEventListener('keydown', seen)
    await w.get('[data-part="edit"]').trigger('keydown', { key: 'Escape' })
    expect(seen).toHaveBeenCalledTimes(1)
    await w.get('[data-part="edit"]').trigger('click')
    await w.get('input').trigger('keydown', { key: 'Enter', isComposing: true })
    expect(w.find('input').exists()).toBe(true)
    await w.get('input').trigger('keydown', { key: 'Escape' })
    expect(w.find('input').exists()).toBe(false)
    expect(seen).toHaveBeenCalledTimes(2)
    document.removeEventListener('keydown', seen)
    w.unmount()
  })
})
