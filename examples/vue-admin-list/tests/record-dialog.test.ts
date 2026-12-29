import { IInput, IFormItem, IspaElement } from '@ispa-tech/element-vue'
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import RecordDialog from '../src/blocks/RecordDialog.vue'
import { en } from '../src/locales/en'

// A record type of its own: the dialog knows nothing about the people of the example.
type Voucher = { code: string }

enableAutoUnmount(afterEach)
afterEach(() => (document.body.innerHTML = ''))

const body = () => new DOMWrapper(document.body)
const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve, 5))
    await flushPromises()
  }
}

async function open(extra: Record<string, unknown> = {}) {
  const props = {
    open: true,
    recordId: null,
    title: 'New voucher',
    text: en.edit,
    blank: (): Voucher => ({ code: '' }),
    load: vi.fn(() => Promise.resolve({ code: 'LOADED' })),
    save: vi.fn((draft: Voucher) => Promise.resolve(draft)),
    onClose: vi.fn(),
    onSaved: vi.fn(),
    ...extra,
  }
  // The component is generic, which `mount` cannot type from a test.
  mount(RecordDialog as any, {
    global: { plugins: [[IspaElement, {}] as [typeof IspaElement, object]] },
    props,
    attachTo: document.body,
    slots: {
      default: ({ draft, errors }: { draft: Voucher; errors: Record<string, string> }) =>
        h(IFormItem, { label: 'Code', name: 'code', help: errors.code }, () => h(IInput, { modelValue: draft.code, 'onUpdate:modelValue': (value: string | number) => (draft.code = String(value)) })),
    },
  })
  await settle()
  return props
}
const code = () => body().get<HTMLInputElement>('dialog input')
const submit = async () => {
  await body().get('dialog form').trigger('submit')
  await settle()
}

describe('RecordDialog', () => {
  it('starts a new record from blank without loading, with the focus in the first field', async () => {
    const props = await open()
    expect(props.load).not.toHaveBeenCalled()
    expect(code().element.value).toBe('')
    expect(document.activeElement).toBe(code().element)
    await code().setValue('SAMPLE10')
    await submit()
    expect(props.save).toHaveBeenCalledWith({ code: 'SAMPLE10' })
    expect(props.onSaved).toHaveBeenCalledOnce()
  })

  it('loads an existing record by its id', async () => {
    const props = await open({ recordId: 7 })
    expect(props.load).toHaveBeenCalledWith(7, expect.anything())
    expect(code().element.value).toBe('LOADED')
  })

  it('shows what the page reads from a rejected save and drops a field error once the field changes', async () => {
    await open({
      save: vi.fn().mockRejectedValue(new Error('taken')),
      readError: () => ({ fields: { code: 'This code is taken' }, message: 'Server said no' }),
    })
    await code().setValue('SAMPLE10')
    await submit()
    expect(body().text()).toContain('This code is taken')
    await code().setValue('SAMPLE11')
    await settle()
    expect(body().text()).not.toContain('This code is taken')
  })

  it('shows the message the page reads from a rejected save', async () => {
    await open({ save: vi.fn().mockRejectedValue(new Error('no')), readError: () => ({ message: 'Server said no' }) })
    await submit()
    expect(body().text()).toContain('Server said no')
  })
})
