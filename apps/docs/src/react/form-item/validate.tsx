import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/form-item.css'
import '@ispa-tech/element-css/input.css'
import { validateValue, type FormRule } from '@ispa-tech/element-core'
import { IButton, IFormItem, IInput } from '@ispa-tech/element-react'
import { useState, type FocusEvent, type FormEvent } from 'react'
import { flushSync } from 'react-dom'

type Name = 'email' | 'password'
type Errors = Partial<Record<Name, string>>

// In the order of the fields: the first one with an error takes the focus.
const RULES: Record<Name, FormRule[]> = {
  email: [{ required: true, message: 'Enter your email' }, { type: 'email', message: 'An email looks like name@example.com' }],
  password: [{ required: true, message: 'Enter a password' }, { min: 8, message: 'Use at least 8 characters' }],
}
const names = Object.keys(RULES) as Name[]

const check = async (name: Name, value: unknown) => (await validateValue(value, RULES[name], { name, validateFirst: true })).errors[0]

// Stands for your own request. The server has the last word, and names the field that it refuses.
async function register(values: Record<Name, string>): Promise<Errors> {
  await new Promise((resolve) => window.setTimeout(resolve, 600))
  return values.email === 'taken@example.com' ? { email: 'This email already has an account' } : {}
}

export default function FormItemValidate() {
  const [errors, setErrors] = useState<Errors>({})
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState('')

  // A message goes when its field changes: it was about the old text.
  const clear = (name: Name) => setErrors((now) => ({ ...now, [name]: undefined }))

  async function checkEmail({ currentTarget: input }: FocusEvent<HTMLInputElement>) {
    const { value } = input
    const error = await check('email', value)
    // An answer about an older text is dropped, and a message that shows, perhaps from the server, stays.
    if (input.value === value) setErrors((now) => (now.email ? now : { ...now, email: error }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form)) as Record<Name, string>
    setSending(true)
    setResult('')
    try {
      let found: Errors = Object.fromEntries(await Promise.all(names.map(async (name) => [name, await check(name, values[name])])))
      if (!names.some((name) => found[name])) found = await register(values)
      const first = names.find((name) => found[name])
      // Drawn before the focus moves, so that a screen reader finds the message on the field.
      flushSync(() => setErrors(found))
      if (first) (form.elements.namedItem(first) as HTMLInputElement).focus()
      else setResult('Account created')
    } catch {
      setResult('The server did not answer. Try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="max-w-xl p-6">
      <h2 className="mb-4 text-sm font-semibold">Checked by the page, said under the field</h2>
      {/* noValidate: the messages are ours, not the browser's. */}
      <form noValidate onSubmit={submit}>
        <IFormItem data-gate-target label="Email" required error={errors.email} extra="taken@example.com is refused by the server.">
          <IInput name="email" type="email" autoComplete="email" readOnly={sending} onChange={() => clear('email')} onBlur={checkEmail} />
        </IFormItem>
        <IFormItem label="Password" required error={errors.password}>
          <IInput name="password" type="password" autoComplete="new-password" readOnly={sending} onChange={() => clear('password')} />
        </IFormItem>
        <IButton type="submit" variant="primary" loading={sending}>Create account</IButton>
      </form>
      <p className="mt-4 text-sm text-ink-muted" role="status">{result}</p>
    </div>
  )
}
