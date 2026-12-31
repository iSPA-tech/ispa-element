// Profile, preferences, theme and password change: each part has its own form, its own button and its own result.
import { applyTheme, IAlert, IButton, ICheckbox, IFormItem, IInput, IRadioGroup, ISelect, ISkeleton, readTheme, type ThemeChoice } from '@ispa-tech/element-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'

type Profile = { name: string; email: string }
type Preferences = { language: string; digest: boolean }
type Password = { current_password: string; password: string; password_confirmation: string }
/** The body of a Laravel 422 answer. */
type Invalid = { errors?: Record<string, string[]> }
type Errors = Partial<Record<string, string>>
type Props = {
  load: () => Promise<Profile & Preferences>
  saveProfile: (values: Profile) => Promise<unknown>
  savePreferences: (values: Preferences) => Promise<unknown>
  changePassword: (values: Password) => Promise<unknown>
}

const languages = [
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Tiếng Việt' },
]
const themes: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'Same as device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]
const empty: Password = { current_password: '', password: '', password_confirmation: '' }

const profileCheck = (v: Profile): Errors => ({
  ...(!v.name.trim() && { name: 'Enter your name.' }),
  ...(!/^\S+@\S+\.\S+$/.test(v.email) && { email: 'Enter your email address.' }),
})
const passwordCheck = (v: Password): Errors => ({
  ...(!v.current_password && { current_password: 'Enter your current password.' }),
  ...(v.password.length < 8 && { password: 'Use at least 8 characters.' }),
  ...((!v.password_confirmation || v.password_confirmation !== v.password) && {
    password_confirmation: v.password_confirmation ? 'The two passwords differ.' : 'Enter the new password again.',
  }),
})

/** One form: a send runs once at a time, field messages stand until the field changes. */
function useForm<T extends object>(initial: T, check: (values: T) => Errors = () => ({})) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [problem, setProblem] = useState('')
  const [said, setSaid] = useState('')
  const [busy, setBusy] = useState(false)
  const running = useRef(false)
  const form = useRef<HTMLFormElement>(null)

  // After the messages are on screen.
  useEffect(() => {
    if (Object.keys(errors).length) form.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
  }, [errors])

  const set = <K extends keyof T & string>(key: K, value: T[K]) => {
    setValues((v) => ({ ...v, [key]: value }))
    setErrors((e) => (e[key] ? Object.fromEntries(Object.entries(e).filter(([k]) => k !== key)) : e))
  }

  async function submit(event: FormEvent, save: (values: T) => Promise<unknown>, done: string, after?: () => void) {
    event.preventDefault()
    if (running.current) return
    setSaid('')
    setProblem('')
    const wrong = check(values)
    setErrors(wrong)
    if (Object.keys(wrong).length) return
    running.current = true
    setBusy(true)
    try {
      await save({ ...values })
      setSaid(done)
      after?.()
    } catch (failure) {
      const fields = Object.entries((failure as Invalid | undefined)?.errors ?? {})
      setErrors(Object.fromEntries(fields.filter(([key]) => key in values).map(([key, list]) => [key, list[0]])))
      // Errors of fields that are not on screen would be invisible.
      const hidden = fields.filter(([key]) => !(key in values)).map(([, list]) => list[0])
      setProblem(fields.length ? ['Check the marked fields.', ...hidden].join(' ') : 'Saving failed. Try again.')
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return { values, set, setValues, errors, problem, said, busy, form, submit }
}

export default function AccountSettings({ load, saveProfile, savePreferences, changePassword }: Props) {
  const profile = useForm<Profile>({ name: '', email: '' }, profileCheck)
  const preferences = useForm<Preferences>({ language: 'en', digest: false })
  const password = useForm<Password>(empty, passwordCheck)
  const [theme, setTheme] = useState(readTheme)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const setProfile = profile.setValues
  const setPreferences = preferences.setValues

  const reload = useCallback(
    (ignore: () => boolean = () => false) => {
      setFailed(false)
      load().then(
        ({ name, email, language, digest }) => {
          if (ignore()) return
          setProfile({ name, email })
          setPreferences({ language, digest })
          setLoaded(true)
        },
        () => !ignore() && setFailed(true),
      )
    },
    [load, setProfile, setPreferences],
  )
  useEffect(() => {
    let gone = false
    reload(() => gone)
    return () => {
      gone = true
    }
  }, [reload])

  /** The theme belongs to the device, so it changes at once and is not part of a save. */
  function choose(value: ThemeChoice) {
    setTheme(value)
    applyTheme(value)
  }

  const alert = (problem: string) =>
    problem && (
      <IAlert variant="danger" className="mb-4">
        {problem}
      </IAlert>
    )
  const said = (text: string) => (
    <p role="status" className="text-sm">
      {text}
    </p>
  )
  const secret = (key: keyof Password, label: string, autoComplete: string) => (
    <IFormItem label={label} htmlFor={key} required error={password.errors[key]}>
      <IInput id={key} type="password" autoComplete={autoComplete} value={password.values[key]} onChange={(e) => password.set(key, e.target.value)} />
    </IFormItem>
  )

  return (
    <div className="flex max-w-lg flex-col divide-y divide-border">
      {failed && (
        <IAlert variant="danger" action={<IButton onClick={() => reload()}>Retry</IButton>}>
          Your settings did not load.
        </IAlert>
      )}
      {!loaded && !failed && (
        <div role="status" aria-label="Loading">
          <ISkeleton lines={6} />
        </div>
      )}
      {loaded && (
        <>
          <section aria-labelledby="account-profile" className="pb-6">
            <h2 id="account-profile" className="mb-3 text-lg font-semibold">
              Profile
            </h2>
            <form ref={profile.form} noValidate onSubmit={(e) => void profile.submit(e, saveProfile, 'Profile saved.')}>
              {alert(profile.problem)}
              <IFormItem label="Name" htmlFor="name" required error={profile.errors.name}>
                <IInput id="name" autoComplete="name" value={profile.values.name} onChange={(e) => profile.set('name', e.target.value)} />
              </IFormItem>
              <IFormItem label="Email" htmlFor="email" required error={profile.errors.email}>
                <IInput id="email" type="email" autoComplete="email" value={profile.values.email} onChange={(e) => profile.set('email', e.target.value)} />
              </IFormItem>
              <div className="flex items-center gap-3">
                <IButton type="submit" variant="primary" loading={profile.busy}>
                  Save profile
                </IButton>
                {said(profile.said)}
              </div>
            </form>
          </section>
          <section aria-labelledby="account-preferences" className="flex flex-col gap-3 py-6">
            <h2 id="account-preferences" className="text-lg font-semibold">
              Preferences
            </h2>
            <fieldset>
              <legend className="mb-1 text-sm">Theme on this device</legend>
              <IRadioGroup value={theme} options={themes} onChange={choose} />
            </fieldset>
            <form ref={preferences.form} className="flex flex-col items-start gap-3" onSubmit={(e) => void preferences.submit(e, savePreferences, 'Preferences saved.')}>
              {alert(preferences.problem)}
              <label className="flex w-full max-w-xs flex-col gap-1 text-sm">
                Language
                <ISelect value={preferences.values.language} options={languages} onChange={(value) => preferences.set('language', value ?? 'en')} />
              </label>
              <ICheckbox checked={preferences.values.digest} onChange={(e) => preferences.set('digest', e.target.checked)}>
                Email me a weekly summary
              </ICheckbox>
              <div className="flex items-center gap-3">
                <IButton type="submit" loading={preferences.busy}>
                  Save preferences
                </IButton>
                {said(preferences.said)}
              </div>
            </form>
          </section>
          <section aria-labelledby="account-password" className="pt-6">
            <h2 id="account-password" className="mb-3 text-lg font-semibold">
              Password
            </h2>
            <form
              ref={password.form}
              noValidate
              // Not kept on the screen longer than needed.
              onSubmit={(e) => void password.submit(e, changePassword, 'Password changed.', () => password.setValues(empty))}
            >
              {alert(password.problem)}
              {/* A password manager files the new password under this name. */}
              <input type="text" value={profile.values.email} autoComplete="username" readOnly hidden />
              {secret('current_password', 'Current password', 'current-password')}
              {secret('password', 'New password', 'new-password')}
              {secret('password_confirmation', 'New password again', 'new-password')}
              <div className="flex items-center gap-3">
                <IButton type="submit" loading={password.busy}>
                  Change password
                </IButton>
                {said(password.said)}
              </div>
            </form>
          </section>
        </>
      )}
    </div>
  )
}
