import { ITable, ITree, type ITableColumn } from '@ispa-tech/element-react-native'
import { useState } from 'react'
import { Holds, type GalleryEntry } from '../gallery'

type Product = { name: string; category: string; stock: number; price: number }

const products: Product[] = [
  { name: 'Stoneware mug', category: 'Kitchen', stock: 42, price: 12.5 },
  { name: 'Linen apron', category: 'Kitchen', stock: 8, price: 34 },
  { name: 'Canvas tote', category: 'Bags', stock: 120, price: 18 },
  { name: 'Wool blanket', category: 'Home', stock: 5, price: 89 },
  { name: 'Oak tray', category: 'Home', stock: 17, price: 27.5 },
  { name: 'Notebook set', category: 'Office', stock: 64, price: 9.9 },
  { name: 'Desk lamp', category: 'Office', stock: 11, price: 45 },
  { name: 'Scented candle', category: 'Home', stock: 33, price: 16 },
]

const columns: ITableColumn<Product>[] = [
  { title: 'Product', dataIndex: 'name', width: 140, fixed: true, sorter: (a, b) => a.name.localeCompare(b.name) },
  { title: 'Category', dataIndex: 'category', width: 92 },
  { title: 'Stock', dataIndex: 'stock', width: 84, align: 'right', sorter: (a, b) => a.stock - b.stock },
  { title: 'Price', dataIndex: 'price', width: 90, align: 'right', sorter: (a, b) => a.price - b.price, render: (_, row) => row.price.toFixed(2) },
]

const categories = [
  {
    key: 'kitchen',
    title: 'Kitchen',
    children: [
      { key: 'cups', title: 'Cups and mugs' },
      { key: 'textiles', title: 'Aprons and towels' },
      { key: 'archive', title: 'Discontinued', disabled: true },
    ],
  },
  { key: 'home', title: 'Home', children: [{ key: 'living', title: 'Living room', children: [{ key: 'blankets', title: 'Blankets and throws' }] }] },
  { key: 'gifts', title: 'Gift cards' },
]

type Order = { id: string; customer: string; total: string }
const customers = ['Lan Tran', 'Minh Vo', 'An Phan', 'Binh Le', 'Hoa Do']
const orders: Order[] = Array.from({ length: 500 }, (_, i) => ({ id: `A-${1000 + i}`, customer: customers[i % customers.length]!, total: (((i * 37) % 900) + 12.5).toFixed(2) }))
const orderColumns: ITableColumn<Order>[] = [
  { title: 'Order', dataIndex: 'id', width: 110, fixed: true, sorter: (a, b) => (a.id < b.id ? -1 : 1) },
  { title: 'Customer', dataIndex: 'customer', width: 150 },
  { title: 'Total', dataIndex: 'total', width: 100, align: 'right' },
]
const warehouses = Array.from({ length: 40 }, (_, i) => ({
  key: `${i}`,
  title: `Warehouse ${i + 1}`,
  children: Array.from({ length: 12 }, (_, j) => ({ key: `${i}-${j}`, title: `Shelf ${j + 1}` })),
}))

function Folders() {
  const [files, setFiles] = useState<Record<string, object[]>>({})
  const load = async ({ key }: { key: string | number }) => {
    await new Promise((done) => setTimeout(done, 900))
    setFiles((old) => ({ ...old, [key]: ['January', 'February'].map((month) => ({ key: `${key}-${month}`, title: `${month}.pdf`, isLeaf: true })) }))
  }
  const data = [
    { key: 'invoices', title: 'Invoices', children: files.invoices },
    { key: 'reports', title: 'Reports', children: files.reports },
    { key: 'readme', title: 'Read me first.txt', isLeaf: true },
  ]
  return (
    <Holds first={['readme'] as Array<string | number>}>
      {(selected, select) => <ITree blockNode treeData={data} selectedKeys={selected} onSelect={select} loadData={load} />}
    </Holds>
  )
}

export const entries: GalleryEntry[] = [
  { name: 'Product table: scroll sideways, press a header to sort', render: () => <ITable dataSource={products} columns={columns} rowKey="name" pagination={false} layout="table" /> },
  {
    name: 'Selection and pages',
    render: () => (
      <Holds first={['Linen apron'] as Array<string | number>}>
        {(chosen, choose) => (
          <ITable
            dataSource={products}
            columns={columns}
            rowKey="name"
            pagination={{ defaultPageSize: 3 }}
            rowSelection={{ selectedRowKeys: chosen, onChange: choose }}
            onRowPress={() => {}}
          />
        )}
      </Holds>
    ),
  },
  { name: 'Empty table', render: () => <ITable dataSource={[]} columns={columns.slice(0, 2)} layout="table" /> },
  {
    name: 'Categories with checkboxes',
    render: () => (
      <Holds first={['kitchen', 'home', 'living'] as Array<string | number>}>
        {(open, setOpen) => (
          <Holds first={['cups'] as Array<string | number>}>
            {(checked, setChecked) => <ITree treeData={categories} checkable showLine expandedKeys={open} onExpand={setOpen} checkedKeys={checked} onCheck={setChecked} />}
          </Holds>
        )}
      </Holds>
    ),
  },
  { name: 'Folders that load when they open', render: () => <Folders /> },
]

// What scrolls by itself stands alone on its page, because React Native has no list in a page that scrolls the same way.
export const longTable: GalleryEntry = {
  name: 'Five hundred orders',
  fills: true,
  render: () => <ITable scrolls layout="table" pagination={false} rowSelection={{}} dataSource={orders} columns={orderColumns} rowKey="id" />,
}
export const longTree: GalleryEntry = { name: 'Forty warehouses with their shelves', fills: true, render: () => <ITree scrolls blockNode treeData={warehouses} /> }
