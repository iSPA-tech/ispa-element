// A form in three steps over one object. Each step is checked on its own and nothing is lost by going back.
import { IAlert, IButton, IFormItem, IInput, IRadioGroup, ISteps } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

type Values = { name: string; email: string; team: string; plan: string }
type Props = { submit: (values: Values) => Promise<unknown> }
type Field = keyof Values

const titles = ['Account', 'Team', 'Review']
const fieldsOf: Field[][] = [['name', 'email'], ['team', 'plan'], []]
const plans = [
  { value: 'free', label: 'Free' },
  { value: 'paid', label: 'Paid' },
]
const problemsOf = (v: Values): Record<Field, string> => ({
  name: v.name.trim() ? '' : 'Enter your name.',
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email) ? '' : 'Enter an email address.',
  team: v.team.trim() ? '' : 'Enter a team name.',
  plan: v.plan ? '' : 'Choose a plan.',
})

export default function SignupWizard({ submit }: Props) {
  const [values, setValues] = useState<Values>({ name: '', email: '', team: '', plan: '' })
  const [step, setStep] = useState(0)
  const [tried, setTried] = useState(false)
  const [sending, setSending] = useState(false)
  const busy = useRef(false)
  const [failed, setFailed] = useState(false)
  const [done, setDone] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  const problems = problemsOf(values)
  const error = (field: Field) => (tried ? problems[field] : '')
  const set = (field: Field) => (value: string) => setValues((last) => ({ ...last, [field]: value }))

  // After a change of step, not on the first load.
  useEffect(() => {
    if (moved.current) heading.current?.focus()
  }, [step, done])

  function go(next: number) {
    moved.current = true
    setStep(next)
    setTried(false)
    setFailed(false)
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (step < titles.length - 1) {
      const wrong = fieldsOf[step].find((field) => problems[field])
      if (!wrong) return go(step + 1)
      setTried(true)
      return form.current?.querySelector<HTMLElement>(wrong === 'plan' ? 'input[type="radio"]' : `#signup-${wrong}`)?.focus()
    }
    if (busy.current) return
    busy.current = true
    setSending(true)
    setFailed(false)
    try {
      await submit(values)
      moved.current = true
      setDone(true)
    } catch {
      setFailed(true)
    } finally {
      busy.current = false
      setSending(false)
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold">Create a team</h1>
      {done ? (
        <p ref={heading} tabIndex={-1} role="status" className="rounded-md text-sm">
          The team {values.team} was created.
        </p>
      ) : (
        <>
          <ISteps current={step} size="small" items={titles.map((title) => ({ title }))} />
          <h2 ref={heading} tabIndex={-1} className="rounded-md font-semibold">
            Step {step + 1} of {titles.length}: {titles[step]}
          </h2>
          <form ref={form} noValidate className="flex flex-col gap-3" onSubmit={(event) => void onSubmit(event)}>
            {step === 0 && (
              <div>
                <IFormItem label="Name" htmlFor="signup-name" required error={error('name')}>
                  <IInput id="signup-name" autoComplete="name" value={values.name} onChange={(e) => set('name')(e.target.value)} />
                </IFormItem>
                <IFormItem label="Email" htmlFor="signup-email" required error={error('email')}>
                  <IInput id="signup-email" type="email" autoComplete="email" value={values.email} onChange={(e) => set('email')(e.target.value)} />
                </IFormItem>
              </div>
            )}
            {step === 1 && (
              <div>
                <IFormItem label="Team name" htmlFor="signup-team" required error={error('team')}>
                  <IInput id="signup-team" value={values.team} onChange={(e) => set('team')(e.target.value)} />
                </IFormItem>
                <IFormItem label="Plan" required error={error('plan')}>
                  <IRadioGroup options={plans} value={values.plan || null} onChange={set('plan')} />
                </IFormItem>
              </div>
            )}
            {step === 2 && (
              <>
                {failed && <IAlert variant="danger">The team was not created. Your answers are still here.</IAlert>}
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  {[
                    ['Name', values.name],
                    ['Email', values.email],
                    ['Team', values.team],
                    ['Plan', plans.find((p) => p.value === values.plan)?.label],
                  ].map(([term, value]) => (
                    <div key={term} className="contents">
                      <dt className="text-ink-muted">{term}</dt>
                      <dd className="min-w-0 wrap-break-word">{value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
            <div className="flex justify-between gap-2">
              {step > 0 ? (
                <IButton disabled={sending} onClick={() => go(step - 1)}>
                  Back
                </IButton>
              ) : (
                <span />
              )}
              {/* Two buttons with keys: one button reused for both would keep the focus into the next step. */}
              {step < 2 ? (
                <IButton key="next" type="submit" variant="primary">
                  Next
                </IButton>
              ) : (
                <IButton key="create" type="submit" variant="primary" loading={sending}>
                  Create team
                </IButton>
              )}
            </div>
          </form>
        </>
      )}
    </section>
  )
}
