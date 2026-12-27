import { IFormItem, IInput } from '@ispa-tech/element-react'
import { act, fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RecordDialog, type RecordDialogProps } from '../src/blocks/RecordDialog'
import { en } from '../src/locales/en'
import { get, settle, text } from './helpers'

// A record type of its own: the dialog knows nothing about the people of the example.
type Voucher = { code: string }

async function open(extra: Partial<RecordDialogProps<Voucher>> = {}) {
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
  render(
    <RecordDialog<Voucher> {...props}>
      {({ draft, set, errors }) => (
        <IFormItem label="Code" error={errors.code}>
          <IInput value={draft.code} onChange={(event) => set('code', event.target.value)} />
        </IFormItem>
      )}
    </RecordDialog>,
  )
  await settle()
  return props
}
const code = () => get<HTMLInputElement>('dialog input')
const type = (value: string) => fireEvent.change(code(), { target: { value } })
const submit = async () => {
  await act(async () => void fireEvent.submit(get('dialog form')))
  await settle()
}

describe('RecordDialog', () => {
  it('starts a new record from blank without loading, with the focus in the first field', async () => {
    const props = await open()
    expect(props.load).not.toHaveBeenCalled()
    expect(code().value).toBe('')
    expect(document.activeElement).toBe(code())
    type('SAMPLE10')
    await submit()
    expect(props.save).toHaveBeenCalledWith({ code: 'SAMPLE10' })
    expect(props.onSaved).toHaveBeenCalledOnce()
  })

  it('loads an existing record by its id', async () => {
    const props = await open({ recordId: 7 })
    expect(props.load).toHaveBeenCalledWith(7, expect.anything())
    expect(code().value).toBe('LOADED')
  })

  it('shows what the page reads from a rejected save and drops a field error once the field changes', async () => {
    await open({
      save: vi.fn().mockRejectedValue(new Error('taken')),
      readError: () => ({ fields: { code: 'This code is taken' }, message: 'Server said no' }),
    })
    type('SAMPLE10')
    await submit()
    expect(text()).toContain('This code is taken')
    type('SAMPLE11')
    await settle()
    expect(text()).not.toContain('This code is taken')
  })

  it('shows the message the page reads from a rejected save', async () => {
    await open({ save: vi.fn().mockRejectedValue(new Error('no')), readError: () => ({ message: 'Server said no' }) })
    await submit()
    expect(text()).toContain('Server said no')
  })
})
