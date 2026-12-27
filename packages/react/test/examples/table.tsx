import '@ispa-tech/element-css/tokens.css'
import '@ispa-tech/element-css/table.css'
import { ITable } from '@ispa-tech/element-react'

const columns = [{ key: 'name', title: 'Name', dataIndex: 'name' }]
const rows = [{ id: 1, name: 'Ada' }, { id: 2, name: 'Grace' }]

export default function Example() {
  return <ITable columns={columns} dataSource={rows} rowKey="id" pagination={false} />
}
