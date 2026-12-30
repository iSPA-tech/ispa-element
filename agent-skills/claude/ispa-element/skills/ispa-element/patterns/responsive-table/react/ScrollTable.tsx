// A table that keeps its columns on a phone: it scrolls sideways and the action stays in view.
import { IButton, ITable, type ITableColumn } from '@ispa-tech/element-react'

type Person = { id: number; name: string; email: string; status: string; joined: string }
type Props = { rows: Person[]; edit: (person: Person) => void }

// React has no `scroll` and no `fixed`: the table scrolls by itself when it is wider than its place, and utilities hold the last column.
// The scroll padding is the width of that column: without it a header that takes the focus can stop behind it.
const held = [
  '[&_table]:min-w-[734px] [&_table]:table-fixed **:data-[part=container]:scroll-pe-21',
  '[&_tr>:last-child]:sticky [&_tr>:last-child]:end-0 [&_tr>:last-child]:z-1 [&_tr>:last-child]:border-s [&_tr>:last-child]:border-s-border',
  '[&_td:last-child]:bg-surface',
].join(' ')

export default function ScrollTable({ rows, edit }: Props) {
  const columns: ITableColumn<Person>[] = [
    { title: 'Name', dataIndex: 'name', width: 180 },
    { title: 'Email', dataIndex: 'email', width: 230 },
    { title: 'Status', dataIndex: 'status', width: 110 },
    { title: 'Joined', dataIndex: 'joined', width: 130, sorter: (a, b) => a.joined.localeCompare(b.joined) },
    {
      title: 'Edit',
      key: 'edit',
      width: 84,
      render: (_, person) => (
        <IButton aria-label={`Edit ${person.name}`} onClick={() => edit(person)}>
          Edit
        </IButton>
      ),
    },
  ]
  return (
    <section aria-label="People, all columns">
      <ITable className={held} columns={columns} dataSource={rows} rowKey="id" size="middle" pagination={false} />
    </section>
  )
}
