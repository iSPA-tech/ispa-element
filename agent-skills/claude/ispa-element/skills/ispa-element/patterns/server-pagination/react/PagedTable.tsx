// A table whose pages come from the server. Only the answer to the newest request is shown.
import { IAlert, IButton, IPagination, ITable, type ITableColumn } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Person = { id: number; name: string; email: string }
type Props = {
  load: (query: { page: number; pageSize: number }, signal: AbortSignal) => Promise<{ rows: Person[]; total: number }>
}

const columns: ITableColumn<Person>[] = [
  { title: 'Name', dataIndex: 'name' },
  { title: 'Email', dataIndex: 'email', ellipsis: true },
]

export default function PagedTable({ load }: Props) {
  const [query, setQuery] = useState({ page: 1, pageSize: 10, attempt: 0 })
  const [rows, setRows] = useState<Person[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const request = useRef(0)

  useEffect(() => {
    const mine = ++request.current
    const controller = new AbortController()
    setLoading(true)
    setFailed(false)
    load({ page: query.page, pageSize: query.pageSize }, controller.signal).then(
      (answer) => {
        // The number is checked as well as aborted: a backend that ignores the signal still answers.
        if (mine !== request.current) return
        setTotal(answer.total)
        const last = Math.max(1, Math.ceil(answer.total / query.pageSize))
        // Rows were removed and this page is gone.
        if (query.page > last) return setQuery({ ...query, page: last })
        setRows(answer.rows)
        setLoading(false)
      },
      () => {
        if (mine !== request.current) return
        setFailed(true)
        setLoading(false)
      },
    )
    return () => controller.abort()
  }, [load, query])

  /** One handler for both changes. A new size starts at page 1 here, so every adapter behaves the same. */
  const change = (page: number, pageSize: number) =>
    setQuery((last) => ({ page: pageSize === last.pageSize ? page : 1, pageSize, attempt: last.attempt }))

  return (
    <section className="flex flex-col gap-3">
      {failed && (
        <IAlert variant="danger" action={<IButton onClick={() => setQuery({ ...query, attempt: query.attempt + 1 })}>Retry</IButton>}>
          This page did not load.
        </IAlert>
      )}
      <ITable columns={columns} dataSource={rows} rowKey="id" loading={loading} pagination={false} />
      <IPagination current={query.page} pageSize={query.pageSize} total={total} showSizeChanger pageSizeOptions={[10, 20]} onChange={change} />
      <p role="status" className="text-sm text-ink-muted">
        {total} people, page {query.page}
      </p>
    </section>
  )
}
