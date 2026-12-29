// Delete with a confirmation beside the button. A failed delete keeps the question open and says what happened.
import { IAlert, IButton, IEmpty, IPopconfirm } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Person = { id: number; name: string }
type Props = { list: () => Promise<Person[]>; remove: (id: number) => Promise<unknown> }

export default function DeletableList({ list, remove }: Props) {
  const [people, setPeople] = useState<Person[] | null>(null)
  const [failure, setFailure] = useState('')
  const [done, setDone] = useState('')
  const region = useRef<HTMLElement>(null)
  /** The position of the row that was deleted, until the focus has moved. */
  const gone = useRef<number>(null)

  useEffect(() => {
    void list().then(setPeople)
  }, [list])

  // The button that had the focus is gone: go to the row that took its place, else to the heading.
  useEffect(() => {
    const at = gone.current
    if (at === null) return
    gone.current = null
    // After the popconfirm has finished with its own focus.
    setTimeout(() => {
      const buttons = region.current?.querySelectorAll<HTMLElement>('li button') ?? []
      ;(buttons[Math.min(at, buttons.length - 1)] ?? region.current?.querySelector('h1'))?.focus()
    })
  }, [people])

  async function destroy(person: Person) {
    setFailure('')
    setDone('')
    try {
      await remove(person.id)
    } catch (error) {
      setFailure(`${person.name} was not deleted.`)
      // Rejecting keeps the popconfirm open with OK usable again.
      throw error
    }
    gone.current = people!.findIndex((p) => p.id === person.id)
    setPeople((last) => last!.filter((p) => p.id !== person.id))
    setDone(`${person.name} was deleted.`)
  }

  return (
    <section ref={region} className="flex flex-col gap-3">
      <h1 tabIndex={-1} className="text-lg font-semibold">
        People
      </h1>
      {failure && <IAlert variant="danger">{failure}</IAlert>}
      <p role="status" className="text-sm text-ink-muted">
        {done}
      </p>
      {people && !people.length && <IEmpty description="No people." />}
      <ul className="divide-y divide-border">
        {people?.map((person) => (
          <li key={person.id} className="flex items-center justify-between gap-2 py-2">
            <span className="min-w-0 wrap-break-word">{person.name}</span>
            <IPopconfirm title={`Delete ${person.name}?`} description="This cannot be undone." okText="Delete" danger onConfirm={() => destroy(person)}>
              <IButton danger aria-label={`Delete ${person.name}`}>
                Delete
              </IButton>
            </IPopconfirm>
          </li>
        ))}
      </ul>
    </section>
  )
}
