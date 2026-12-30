import './styles.ts'
import { IButton, IFormItem, IInput, IInputNumber, IRadioGroup } from '@ispa-tech/element-react'
import { useRef, useState } from 'react'
import { modelIs, send } from './record.ts'

const KINDS = [{ value: 'late', label: 'Late' }, { value: 'lost', label: 'Lost' }]
const FIRST = [{ reason: 'First', copies: 1 as number | null, kind: 'late' }, { reason: '', copies: 2 as number | null, kind: 'lost' }]
type Values = (typeof FIRST)[number]

function Row({ label, first, tell }: { label: string; first: Values; tell: (values: Values) => void }) {
  const [values, setValues] = useState(first)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  tell(values)
  const set = (part: Partial<Values>) => setValues((now) => ({ ...now, ...part }))
  async function save() {
    setSaving(true)
    await send(values)
    setSaving(false)
  }
  return (
    <form aria-label={label} noValidate onSubmit={(event) => (event.preventDefault(), values.reason ? (setError(''), void save()) : setError('Say why'))}>
      <IFormItem label="Reason" status={error && 'error'} help={error || undefined}><IInput name="reason" value={values.reason} onChange={(event) => set({ reason: event.target.value })} /></IFormItem>
      <IFormItem label="Copies"><IInputNumber name="copies" value={values.copies} onChange={(copies) => set({ copies })} /></IFormItem>
      <IFormItem label="Kind"><IRadioGroup name="kind" options={KINDS} value={values.kind} onChange={(kind) => set({ kind })} /></IFormItem>
      <IButton type="submit" loading={saving}>Save</IButton>
    </form>
  )
}

export default function TwoForms() {
  const now = useRef(FIRST)
  modelIs(() => now.current)
  return FIRST.map((first, i) => <Row key={i} label={`Form ${i + 1}`} first={first} tell={(values) => void (now.current = now.current.map((one, at) => (at === i ? values : one)))} />)
}
