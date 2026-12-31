import { IButton, ITable, type ITableColumn } from '@ispa-tech/element-react'
import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/table.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/checkbox.css'
import '@ispa-tech/element-css/pagination.css'
import '@ispa-tech/element-css/spin.css'
import '@ispa-tech/element-css/empty.css'
import '@ispa-tech/element-css/select.css'
import { useEffect, useState } from 'react'
import { loans, type Loan } from './table-fit'

const q = new URLSearchParams(location.search)
const plain = q.has('plain')
const data: Loan[] = q.has('empty') ? [] : q.has('many') ? Array.from({ length: 500 }, (_, i) => ({ ...loans[i % 3]!, id: i + 1 })) : loans
export default function Page() {
  const [chosen, setChosen] = useState<Array<string | number>>([])
  const [width, setWidth] = useState(Number(q.get('width')) || undefined)
  const [clicked, setClicked] = useState('')
  useEffect(() => void Object.assign(window, { setWidth }), [])
  const columns: Array<ITableColumn<Loan>> = [
    { title: 'Book', dataIndex: 'book', sorter: (a, b) => a.book.localeCompare(b.book), render: (_, row) => <a href="#book">{row.book}</a> },
    { title: 'Reader', dataIndex: 'reader' },
    { title: 'Category', dataIndex: 'category', fold: plain ? undefined : 'lg' },
    { title: 'Fecha de devolución prevista', dataIndex: 'due', width: 130, sorter: (a, b) => a.due.localeCompare(b.due) },
    {
      title: 'Copies', dataIndex: 'copies', align: 'right', width: 90,
      render: (_, row) => <input name={`copies-${row.id}`} defaultValue={row.copies} aria-label={`Copies ${row.id}`} size={3} className="rounded border border-border-strong px-1" />,
    },
    { title: 'Note', dataIndex: 'note', fold: plain ? undefined : 'md' },
    {
      title: 'Actions', key: 'actions', align: 'right', label: false,
      render: (_, row) => (
        <span className="inline-flex gap-1">
          <IButton size="sm" onClick={() => setClicked(`renew ${row.id}`)}>Renew {row.id}</IButton>
          <IButton size="sm" variant="text">Return {row.id}</IButton>
        </span>
      ),
    },
  ]
  return (
    <>
      <button type="button">Before</button>
      <form id="form" onSubmit={(event) => event.preventDefault()}>
        <div id="box" style={{ width }}>
          <ITable<Loan>
            columns={columns}
            dataSource={data}
            rowKey="id"
            caption="Loans"
            size="small"
            stack={plain ? undefined : 'sm'}
            loading={q.has('loading')}
            rowSelection={q.has('bare') ? undefined : { selectedRowKeys: chosen, onChange: setChosen }}
            pagination={q.has('many') ? { pageSize: 100 } : { pageSize: 2 }}
          />
        </div>
      </form>
      <button type="button">After</button>
      <output id="clicked">{clicked}</output>
    </>
  )
}
