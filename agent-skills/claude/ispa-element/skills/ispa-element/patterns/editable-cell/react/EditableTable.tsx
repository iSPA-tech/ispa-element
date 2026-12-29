// A table whose names are edited in place. One save for a record at a time, and no older answer replaces a newer edit.
import { IAlert, IButton, IEditableText, ITable, type ITableColumn } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Person = { id: number; name: string; email: string }
type Props = {
  list: () => Promise<Person[]>
  save: (id: number, name: string) => Promise<unknown>
}

export default function EditableTable({ list, save }: Props) {
  const [rows, setRows] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  /** Outside the cells: a reload draws new cells while a save may still be running. */
  const pending = useRef(new Set<number>())
  /** What was saved, and when, counted against the start of each load. */
  const saved = useRef(new Map<number, { name: string; at: number }>())
  const clock = useRef(0)
  const request = useRef(0)

  async function reload() {
    const mine = ++request.current
    const started = ++clock.current
    setLoading(true)
    setFailed(false)
    try {
      const answer = await list()
      if (mine !== request.current) return
      // This answer may have left the server before a save that has finished since.
      setRows(
        answer.map((row) => {
          const newer = saved.current.get(row.id)
          return newer && newer.at > started ? { ...row, name: newer.name } : row
        }),
      )
    } catch {
      if (mine === request.current) setFailed(true)
    }
    if (mine === request.current) setLoading(false)
  }

  useEffect(() => {
    void reload()
  }, [list])

  /** A returned text is an error: the field opens again with it and keeps what was typed. */
  async function commit(id: number, name: string) {
    if (pending.current.has(id)) return 'The last change is still being saved. Press Enter again in a moment.'
    pending.current.add(id)
    try {
      await save(id, name)
      saved.current.set(id, { name, at: ++clock.current })
      setRows((last) => last.map((row) => (row.id === id ? { ...row, name } : row)))
    } catch {
      return 'Saving failed. Press Enter to try again or Escape to undo.'
    } finally {
      pending.current.delete(id)
    }
  }

  const columns: ITableColumn<Person>[] = [
    {
      title: 'Name',
      dataIndex: 'name',
      render: (_, row) => (
        <IEditableText className="min-w-48" value={row.name} label={`name of ${row.name}`} maxLength={80} onSave={(name) => commit(row.id, name)} />
      ),
    },
    { title: 'Email', dataIndex: 'email', ellipsis: true },
  ]

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">People</h1>
        <IButton loading={loading} onClick={() => void reload()}>
          Reload
        </IButton>
      </div>
      {failed && <IAlert variant="danger">The list did not load.</IAlert>}
      {loading ? (
        <p role="status" className="text-sm text-ink-muted">
          Loading
        </p>
      ) : (
        <ITable columns={columns} dataSource={rows} rowKey="id" pagination={false} />
      )}
    </section>
  )
}
