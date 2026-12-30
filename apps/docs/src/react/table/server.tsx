import '@ispa-tech/element-css/checkbox.css'
import '@ispa-tech/element-css/empty.css'
import '@ispa-tech/element-css/pagination.css'
import '@ispa-tech/element-css/select.css'
import '@ispa-tech/element-css/spin.css'
import '@ispa-tech/element-css/table.css'
import '@ispa-tech/element-css/tag.css'
import { ITable, ITag, type ITableColumn, type ITableSorter } from '@ispa-tech/element-react'
import { useState } from 'react'

type Parish = { uuid: string; name: string; deanery: string; members: number; status: string }
const deaneries = ['Northgate', 'Riverside', 'Eastside', 'Westfield']
const all: Parish[] = Array.from({ length: 23 }, (_, i) => ({
  uuid: `p${i + 1}`,
  name: `Parish ${i + 1}`,
  deanery: deaneries[i % 4]!,
  members: 120 + ((i * 37) % 400),
  status: i % 5 === 0 ? 'draft' : 'active',
}))
const columnsFor = (order: ITableSorter['order']): Array<ITableColumn<Parish>> => [
  { title: 'Parish', dataIndex: 'name', width: 180 },
  { title: 'Deanery', dataIndex: 'deanery', width: 160 },
  { title: 'Members', dataIndex: 'members', width: 120, align: 'right', sorter: true, sortOrder: order },
  { title: 'Status', dataIndex: 'status', width: 120, render: (_, record) => <ITag color={record.status === 'active' ? 'success' : 'default'}>{record.status}</ITag> },
]

export default function TableServer() {
  // A server page: the example cuts it, as an API would.
  const [page, setPage] = useState(1)
  const [order, setOrder] = useState<ITableSorter['order']>(null)
  const sorted = order ? [...all].sort((a, b) => (order === 'ascend' ? a.members - b.members : b.members - a.members)) : all
  const [chosen, setChosen] = useState<Array<string | number>>([])
  const [log, setLog] = useState('Nothing yet')
  return (
    <div className="space-y-8 p-6">
      <section aria-labelledby="table-server">
        <h2 id="table-server" className="mb-3 text-sm font-semibold">Server pages, sort and selection</h2>
        <ITable
          columns={columnsFor(order)}
          dataSource={sorted.slice((page - 1) * 10, page * 10)}
          rowKey="uuid"
          size="small"
          data-testid="server"
          pagination={{ current: page, pageSize: 10, total: all.length }}
          rowSelection={{ selectedRowKeys: chosen, onChange: setChosen }}
          onChange={(pagination, _filters, sorter) => {
            setPage(pagination.current)
            setOrder(sorter.order)
            setLog(`change page ${pagination.current} order ${sorter.order ?? 'none'}`)
          }}
        />
        <p className="mt-2 text-sm text-ink-muted" data-testid="log">{log}</p>
        <p className="text-sm text-ink-muted" data-testid="chosen">{`${chosen.length} selected`}</p>
      </section>

      <section aria-labelledby="table-empty">
        <h2 id="table-empty" className="mb-3 text-sm font-semibold">Empty, middle size</h2>
        <div style={{ width: 'min(480px, 100%)', fontSize: 14, lineHeight: '22px', color: 'var(--color-ink)' }} data-gate-target>
          <ITable columns={columnsFor(null).slice(1)} rowKey="uuid" size="middle" />
        </div>
      </section>
    </div>
  )
}
