import { IButton, ICollapse, IDatePicker, IFormItem, IInput, IModal, ISelect, useIspaForm } from '@ispa-tech/element-react'
import { useState } from 'react'

interface Order { name: string; size: string | null; day: Date | null; rows: Array<{ id: number; title: string }>; note: string }
const first: Order = { name: '', size: null, day: null, rows: [{ id: 1, title: 'One' }, { id: 2, title: '' }], note: '' }

/** `window.sent` has what was sent; `window.answer(errors)` is the server. */
const page = window as unknown as { sent: Order[]; answer: (errors?: Record<string, string>) => void }
page.sent = []

function Form({ onClose }: { onClose?: () => void }) {
  const form = useIspaForm<Order>({
    initial: first,
    fields: ({ rows }) => ({
      name: { label: 'Name', rules: [{ required: true }, { validator: async (_, value) => { await new Promise((done) => setTimeout(done, 30)); if (value === 'taken') throw new Error('Taken') } }] },
      size: { label: 'Size', rules: [{ required: true }] },
      day: { label: 'Day' },
      note: { label: 'Note' },
      ...Object.fromEntries(rows.map((row, i) => [`rows.${i}.title`, { label: `Row ${row.id}`, rules: [{ required: true }] }])),
    }),
    async onSubmit(values, { setErrors }) {
      page.sent.push(values)
      const errors = await new Promise<Record<string, string> | undefined>((done) => (page.answer = done))
      if (errors) setErrors(errors)
      else onClose?.()
    },
  })
  return (
    <form {...form.props}>
      <IFormItem {...form.item('name')}><IInput {...form.control('name')} /></IFormItem>
      <IFormItem {...form.item('size')}><ISelect {...form.control('size')} allowClear options={[{ value: 's', label: 'Small' }, { value: 'l', label: 'Large' }]} /></IFormItem>
      <IFormItem {...form.item('day')}><IDatePicker {...form.control('day')} /></IFormItem>
      {form.values.rows.map((row, i) => <IFormItem key={row.id} {...form.item(`rows.${i}.title`)}><IInput {...form.control(`rows.${i}.title`)} /></IFormItem>)}
      <ICollapse items={[{ key: 'more', header: 'More', forceRender: true, content: <IFormItem {...form.item('note')}><IInput {...form.control('note')} /></IFormItem> }]} />
      <IButton onClick={() => form.set('rows', (rows) => [...rows].reverse())}>Turn</IButton>
      <IButton type="reset">Undo</IButton>
      <IButton type="submit" variant="primary" loading={form.pending}>Save</IButton>
    </form>
  )
}

export default function ReactForm() {
  const [open, setOpen] = useState(false)
  return (
    <main style={{ maxWidth: 480, margin: '0 auto', padding: 16 }}>
      <h1>Form</h1>
      <section id="plain"><Form /></section>
      <IButton onClick={() => setOpen(true)}>Open</IButton>
      <IModal open={open} title="Order" footer={null} onClose={() => setOpen(false)}>{open && <Form onClose={() => setOpen(false)} />}</IModal>
    </main>
  )
}
