// Email and password. One request per press, one message for a wrong pair, the password kept out of the address and logs.
import { IAlert, IButton, ICheckbox, IFormItem, IInput } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

type Credentials = { email: string; password: string; remember: boolean }
type Props = { login: (credentials: Credentials) => Promise<unknown>; onSuccess?: () => void }

export default function LoginForm({ login, onSuccess }: Props) {
  const [values, setValues] = useState<Credentials>({ email: '', password: '', remember: false })
  const [tried, setTried] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const running = useRef(false)
  const [signedIn, setSignedIn] = useState(false)
  const password = useRef<HTMLInputElement>(null)

  const problems = {
    email: /^[^@\s]+@[^@\s]+$/.test(values.email) ? '' : 'Enter your email address.',
    password: values.password ? '' : 'Enter your password.',
  }

  useEffect(() => {
    if (error) password.current?.focus()
  }, [error])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (running.current) return
    setTried(true)
    const wrong = (['email', 'password'] as const).find((field) => problems[field])
    if (wrong) return document.getElementById(`login-${wrong}`)?.focus()
    running.current = true
    setBusy(true)
    setError('')
    try {
      await login(values)
      setSignedIn(true)
      onSuccess?.()
    } catch {
      // The same words for an unknown email and a wrong password.
      setError('The email or password is wrong.')
      setValues((last) => ({ ...last, password: '' }))
      setTried(false)
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <h1 className="mb-4 text-xl font-semibold">Sign in</h1>
      {/* `post` keeps the password out of the address if the script is not there to stop the submit. */}
      <form method="post" noValidate onSubmit={(event) => void submit(event)}>
        {error && (
          <IAlert variant="danger" className="mb-4">
            {error}
          </IAlert>
        )}
        <IFormItem label="Email" htmlFor="login-email" required error={tried ? problems.email : ''}>
          <IInput id="login-email" name="email" type="email" autoComplete="username" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} />
        </IFormItem>
        <IFormItem label="Password" htmlFor="login-password" required error={tried ? problems.password : ''}>
          <IInput
            ref={password}
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={(e) => setValues({ ...values, password: e.target.value })}
          />
        </IFormItem>
        <div className="mb-4">
          <ICheckbox checked={values.remember} onChange={(e) => setValues({ ...values, remember: e.target.checked })}>
            Keep me signed in
          </ICheckbox>
        </div>
        <IButton type="submit" variant="primary" block loading={busy}>
          Sign in
        </IButton>
        <p role="status" className="mt-2 text-sm text-success-ink">
          {signedIn ? 'Signed in.' : ''}
        </p>
      </form>
    </div>
  )
}
