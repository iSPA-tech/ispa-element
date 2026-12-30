// The same records as a table on a wide screen and as a list of cards on a phone.
import { IButton, ITable, ITag, type ITableColumn } from '@ispa-tech/element-react'

type Person = { id: number; name: string; email: string; status: string; joined: string }
type Props = { rows: Person[]; edit: (person: Person) => void }

/** What stands beside the name, in the table and on the card. A field that is added here is in both. */
const fields = [
  { title: 'Email', dataIndex: 'email' },
  { title: 'Joined', dataIndex: 'joined' },
] as const

export default function TableOrCards({ rows, edit }: Props) {
  const columns: ITableColumn<Person>[] = [
    { title: 'Name', dataIndex: 'name' },
    ...fields,
    { title: 'Status', key: 'status', render: (_, person) => <ITag>{person.status}</ITag> },
    {
      title: 'Edit',
      key: 'edit',
      align: 'right',
      render: (_, person) => (
        <IButton aria-label={`Edit ${person.name}`} onClick={() => edit(person)}>
          Edit
        </IButton>
      ),
    },
  ]
  return (
    <section aria-label="People">
      {/* Both are in the page and `display: none` hides one from everybody, so nothing is read twice and no script has to know the width. */}
      <ITable className="max-md:hidden" columns={columns} dataSource={rows} rowKey="id" size="middle" pagination={false} />
      {rows.length ? (
        <ul role="list" className="flex flex-col gap-3 md:hidden">
          {rows.map((person) => (
            <li key={person.id} className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 font-semibold wrap-anywhere">{person.name}</p>
                <ITag>{person.status}</ITag>
              </div>
              <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
                {fields.map((field) => (
                  <div key={field.dataIndex} className="contents">
                    <dt className="text-ink-muted">{field.title}</dt>
                    <dd className="wrap-anywhere">{person[field.dataIndex]}</dd>
                  </div>
                ))}
              </dl>
              <IButton block className="mt-3" size="lg" aria-label={`Edit ${person.name}`} onClick={() => edit(person)}>
                Edit
              </IButton>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-8 text-center text-ink-muted md:hidden">No people yet.</p>
      )}
    </section>
  )
}
