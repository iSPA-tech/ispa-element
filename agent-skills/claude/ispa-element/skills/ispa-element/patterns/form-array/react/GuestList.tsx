// A list of rows in one form: add, remove, reorder, a rule for each row and one for the list. React has no form component.
import { IAlert, IButton, IFormItem, IInput } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

type Guest = { key: number; name: string }
type Props = { initial: { name: string }[]; save: (values: { guests: { name: string }[] }) => Promise<unknown> }

const nameError = (guest: Guest) => (guest.name.trim() ? '' : 'Enter the name of the guest.')
const listError = (guests: Guest[]) => {
  if (!guests.length) return 'Add at least one guest.'
  if (guests.length > 5) return 'A booking takes at most 5 guests.'
  const names = guests.map((guest) => guest.name.trim().toLowerCase()).filter(Boolean)
  return new Set(names).size === names.length ? '' : 'Each guest needs a different name.'
}
const input = (guest: Guest) => `#guest-${guest.key}`

export default function GuestList({ initial, save }: Props) {
  const [guests, setGuests] = useState<Guest[]>(() => initial.map((guest, i) => ({ key: i + 1, name: guest.name })))
  const lastKey = useRef(initial.length)
  const [tried, setTried] = useState(false)
  const [moved, setMoved] = useState('')
  const [result, setResult] = useState('')
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  /** What gets the focus once the rows are drawn: the first of these that can take it. */
  const wanted = useRef<string[]>([])

  const focus = (selectors: string[]) => {
    for (const selector of selectors) {
      const target = form.current?.querySelector<HTMLElement>(selector)
      if (target) return target.focus()
    }
  }
  useEffect(() => {
    focus(wanted.current)
    wanted.current = []
  }, [guests])

  function add() {
    const guest = { key: ++lastKey.current, name: '' }
    wanted.current = [input(guest)]
    setGuests([...guests, guest])
  }

  function remove(index: number) {
    const rest = guests.filter((_, i) => i !== index)
    const next = rest[index]
    wanted.current = [next ? input(next) : '#guest-add']
    setGuests(rest)
  }

  function move(index: number, by: -1 | 1) {
    const rows = [...guests]
    const [guest] = rows.splice(index, 1)
    rows.splice(index + by, 0, guest!)
    setMoved(`${guest!.name || 'The guest'} is now guest ${index + by + 1}.`)
    // Moving the row takes the focus away, and at an end the same button is disabled.
    const at = `[data-row="${guest!.key}"] [data-move`
    wanted.current = [`${at}="${by}"]:not(:disabled)`, `${at}="${-by}"]:not(:disabled)`]
    setGuests(rows)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy.current) return
    setTried(true)
    const wrong = guests.find((guest) => nameError(guest))
    if (wrong) return focus([input(wrong)])
    if (listError(guests)) return focus(['#guest-add'])
    busy.current = true
    setSaving(true)
    setResult('')
    try {
      await save({ guests: guests.map(({ name }) => ({ name })) })
      setResult('Saved.')
    } catch {
      setResult('Saving failed. The list is unchanged.')
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  const problem = tried ? listError(guests) : ''
  return (
    <form ref={form} noValidate onSubmit={(event) => void submit(event)}>
      <ol>
        {guests.map((guest, index) => (
          <li key={guest.key} data-row={guest.key} className="flex flex-wrap items-start gap-x-2">
            <IFormItem className="min-w-0 grow basis-48" label={`Guest ${index + 1}`} htmlFor={`guest-${guest.key}`} required error={tried ? nameError(guest) : ''}>
              <IInput
                id={`guest-${guest.key}`}
                value={guest.name}
                onChange={(e) => setGuests(guests.map((each) => (each.key === guest.key ? { ...each, name: e.target.value } : each)))}
              />
            </IFormItem>
            <div className="mb-6 flex gap-1 sm:mt-7.5">
              <IButton data-move="-1" aria-label={`Move guest ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}>
                Up
              </IButton>
              <IButton data-move="1" aria-label={`Move guest ${index + 1} down`} disabled={index === guests.length - 1} onClick={() => move(index, 1)}>
                Down
              </IButton>
              <IButton danger aria-label={`Remove guest ${index + 1}`} onClick={() => remove(index)}>
                Remove
              </IButton>
            </div>
          </li>
        ))}
      </ol>
      {problem && (
        <IAlert variant="danger" className="mb-2">
          <span id="guest-list-error">{problem}</span>
        </IAlert>
      )}
      <IButton id="guest-add" className="mb-6" aria-describedby={problem ? 'guest-list-error' : undefined} onClick={add}>
        Add guest
      </IButton>
      <p role="status" className="sr-only">
        {moved}
      </p>
      <div>
        <IButton type="submit" variant="primary" loading={saving}>
          Save
        </IButton>
      </div>
      <p role="status" className="mt-2 text-sm">
        {result}
      </p>
    </form>
  )
}
