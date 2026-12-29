import { IFormItem, IInput, ISelect } from '@ispa-tech/element-react'
import type { Messages } from '../locales/en'
import { FieldError, type Person, type Role, type Status } from '../types'
import { RecordDialog } from './RecordDialog'

// Something before and after the @, and a dot in the domain. `type="email"` alone would accept `a@b`.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const blank = (): Person => ({ id: '', name: '', email: '', role: 'viewer', status: 'active', joined: '' })
const readError = (error: unknown) => (error instanceof FieldError ? { fields: error.fields } : undefined)

export function EditForm({
  recordId,
  roles,
  statuses,
  text,
  load,
  save,
  onClose,
  onSaved,
  onAfterClose,
}: {
  /** The record to edit. `null` keeps the dialog closed. */
  recordId: string | null
  roles: Messages['roles']
  statuses: Messages['statuses']
  text: Messages['edit']
  load: (id: string, signal: AbortSignal) => Promise<Person>
  save: (person: Person) => Promise<Person>
  onClose: () => void
  onSaved: (person: Person) => void
  /** Runs once the dialog has left the screen. Use it to put the focus back. */
  onAfterClose?: () => void
}) {
  const validate = ({ name, email }: Person) => ({
    name: name.trim() ? undefined : text.nameRequired,
    email: !email ? text.emailRequired : EMAIL.test(email) ? undefined : text.emailInvalid,
  })
  const errorText = (code?: string) => (code ? (text.errors[code] ?? code) : undefined)
  const roleOptions = (Object.keys(roles) as Role[]).map((value) => ({ value, label: roles[value] }))
  const statusOptions = (Object.keys(statuses) as Status[]).map((value) => ({ value, label: statuses[value] }))

  return (
    <RecordDialog<Person>
      open={recordId !== null}
      recordId={recordId}
      title={text.title}
      name="edit"
      text={text}
      blank={blank}
      load={(id, signal) => load(String(id), signal)}
      save={save}
      validate={validate}
      readError={readError}
      onClose={onClose}
      onSaved={onSaved}
      onAfterClose={onAfterClose}
    >
      {({ draft, set, saving, invalid, errors, blur }) => (
        <>
          <IFormItem label={text.name} htmlFor="edit_name" required error={invalid.name}>
            <IInput value={draft.name} readOnly={saving} autoComplete="off" onChange={(event) => set('name', event.target.value)} onBlur={() => blur('name')} />
          </IFormItem>
          <IFormItem label={text.email} htmlFor="edit_email" required error={invalid.email ?? errorText(errors.email)}>
            <IInput type="email" value={draft.email} readOnly={saving} autoComplete="off" onChange={(event) => set('email', event.target.value)} onBlur={() => blur('email')} />
          </IFormItem>
          <IFormItem label={text.role} htmlFor="edit_role">
            <ISelect<Role> value={draft.role} options={roleOptions} disabled={saving} onChange={(value) => value && set('role', value)} />
          </IFormItem>
          <IFormItem label={text.status} htmlFor="edit_status">
            <ISelect<Status> value={draft.status} options={statusOptions} disabled={saving} onChange={(value) => value && set('status', value)} />
          </IFormItem>
        </>
      )}
    </RecordDialog>
  )
}
