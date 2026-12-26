import { ITable, ITag, type ITableColumn } from '@ispa-tech/element-react-native'
import { useState } from 'react'

type Order = { id: string; customer: string; total: number; paid: boolean }

const orders: Order[] = [
  { id: 'A-1001', customer: 'Lan Tran', total: 86.5, paid: true },
  { id: 'A-1002', customer: 'Minh Vo', total: 24, paid: false },
  { id: 'A-1003', customer: 'An Phan', total: 132.9, paid: true },
]

const columns: ITableColumn<Order>[] = [
  { title: 'Order', dataIndex: 'id' },
  { title: 'Customer', dataIndex: 'customer' },
  {
    title: 'Total',
    dataIndex: 'total',
    align: 'right',
    sorter: (a, b) => a.total - b.total,
    render: (_, order) => `$${order.total.toFixed(2)}`,
  },
  { title: 'Paid', dataIndex: 'paid', render: (_, { paid }) => <ITag color={paid ? 'success' : 'warning'}>{paid ? 'Paid' : 'Due'}</ITag> },
]

export default function TableExample() {
  const [selected, setSelected] = useState<Array<string | number>>([])

  // Below a width of 600 the rows are cards; `layout="table"` keeps the columns, and with them the sorting.
  const selection = { selectedRowKeys: selected, onChange: setSelected }

  return <ITable rowKey="id" columns={columns} dataSource={orders} pagination={false} rowSelection={selection} />
}
