// Select rows and act on all of them. The selection survives a failure and is cleared after success.
import { IAlert, IButton, IPopconfirm, ITable, type ITableColumn } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Person = { id: number; name: string; status: string }
type Props = { list: () => Promise<Person[]>; archive: (ids: number[]) => Promise<unknown> }

const columns: ITableColumn<Person>[] = [
  { title: 'Name', dataIndex: 'name' },
  { title: 'Status', dataIndex: 'status' },
]

export default function BulkTable({ list, archive }: Props) {
  const [rows, setRows] = useState<Person[] | null>(null)
  const [selected, setSelected] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const running = useRef(false)
  const [failed, setFailed] = useState(false)
  const [done, setDone] = useState('')

  useEffect(() => {
    void list().then(setRows)
  }, [list])

  async function run() {
    if (running.current) return
    running.current = true
    setBusy(true)
    setFailed(false)
    setDone('')
    const ids = [...selected]
    try {
      await archive(ids)
    } catch (error) {
      setFailed(true)
      throw error
    } finally {
      running.current = false
      setBusy(false)
    }
    setRows((last) => last!.filter((row) => !ids.includes(row.id)))
    setSelected([])
    setDone(`${ids.length} archived.`)
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <p role="status" className="grow text-sm text-ink-muted">
          {selected.length ? `${selected.length} selected` : done || 'Nothing selected'}
        </p>
        {selected.length > 0 && <IButton onClick={() => setSelected([])}>Clear selection</IButton>}
        <IPopconfirm title={`Archive ${selected.length} people?`} okText="Archive" disabled={!selected.length} onConfirm={run}>
          <IButton variant="primary" disabled={!selected.length} loading={busy}>
            Archive
          </IButton>
        </IPopconfirm>
      </div>
      {failed && <IAlert variant="danger">Archiving failed. The selection is unchanged.</IAlert>}
      <ITable
        columns={columns}
        dataSource={rows ?? []}
        rowKey="id"
        loading={rows === null}
        pagination={false}
        rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys as number[]) }}
      />
    </section>
  )
}
