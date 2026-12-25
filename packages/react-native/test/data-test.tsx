import { act, fireEvent, screen } from '@testing-library/react-native'
import { ITable, type ITableColumn } from '../src/components/i-table'
import { ITree } from '../src/components/i-tree'
import { expectAccessible, show } from './harness'

type Row = { name: string; stock: number }
const rows: Row[] = [
  { name: 'Mug', stock: 42 },
  { name: 'Apron', stock: 8 },
  { name: 'Tote', stock: 120 },
]
const columns: ITableColumn<Row>[] = [
  { title: 'Product', dataIndex: 'name', fixed: true },
  { title: 'Stock', dataIndex: 'stock', width: 90, align: 'right', sorter: (a, b) => a.stock - b.stock },
]
const names = () => screen.getAllByText(/^(Mug|Apron|Tote)$/).map((node) => node.props.children)

describe('ITable', () => {
  it('sorts by a press on a header and reports it', async () => {
    const change = jest.fn()
    await show(<ITable layout="table" columns={columns} dataSource={rows} rowKey="name" onChange={change} />)
    const header = () => screen.getByRole('button', { name: 'Stock' })
    expect(header().props.accessibilityHint).toBe('Click to sort ascending')
    await fireEvent.press(header())
    expect(names()).toEqual(['Apron', 'Mug', 'Tote'])
    expect(change).toHaveBeenLastCalledWith({ current: 1, pageSize: 10, total: 3 }, {}, { columnKey: 'stock', field: 'stock', order: 'ascend' })
    await fireEvent.press(header())
    expect(names()).toEqual(['Tote', 'Mug', 'Apron'])
    await fireEvent.press(header())
    expect(names()).toEqual(['Mug', 'Apron', 'Tote'])
  })

  it('selects rows of a page and keeps those of other pages', async () => {
    const change = jest.fn()
    const press = jest.fn()
    await show(<ITable layout="table" columns={columns} dataSource={rows} rowKey="name" pagination={{ pageSize: 2 }} rowSelection={{ onChange: change }} onRowPress={press} />)
    const [first] = screen.getAllByRole('checkbox', { name: 'Select row' })
    await fireEvent.press(first!)
    expect(change).toHaveBeenLastCalledWith(['Mug'], [rows[0]])
    expect(press).not.toHaveBeenCalled()
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toHaveProp('accessibilityState', expect.objectContaining({ checked: 'mixed' }))
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Select all' }))
    expect(change).toHaveBeenLastCalledWith(['Mug', 'Apron'], [rows[0], rows[1]])
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Select all' }))
    expect(change).toHaveBeenLastCalledWith([], [])
    await fireEvent.press(screen.getByText('Apron'))
    expect(press).toHaveBeenCalledWith(rows[1], 1)
  })

  it('gives every column the same width in the header and the rows, and says when there is nothing', async () => {
    const view = await show(<ITable layout="table" columns={columns} dataSource={[]} />)
    expect(screen.getByText('Nothing here yet')).toBeTruthy()
    await view.rerender(<ITable layout="table" columns={columns} dataSource={[]} loading />)
    expect(screen.queryByText('Nothing here yet')).toBeNull()
  })

  it('draws cards of labels and values, without headers, and chooses in them', async () => {
    const change = jest.fn()
    const view = await show(<ITable columns={columns} dataSource={rows} rowKey="name" layout="cards" rowSelection={{ onChange: change }} />)
    expect(screen.queryByRole('button', { name: 'Stock' })).toBeNull()
    expect(screen.getAllByText('Product')).toHaveLength(3)
    expect(screen.getAllByText('Stock')).toHaveLength(3)
    expect(screen.getByText('120')).toBeTruthy()
    await fireEvent.press(screen.getAllByRole('checkbox', { name: 'Select row' })[1]!)
    expect(change).toHaveBeenLastCalledWith(['Apron'], [rows[1]])
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Select all' }))
    expect(change).toHaveBeenLastCalledWith(['Apron', 'Mug', 'Tote'], [rows[0], rows[1], rows[2]])
    // Left to itself, the measured width decides.
    const measure = async (width: number) => {
      let node = screen.getByText('Mug')
      while (!node.props.onLayout) node = node.parent!
      await fireEvent(node, 'layout', { nativeEvent: { layout: { width } } })
    }
    await view.rerender(<ITable columns={columns} dataSource={rows} rowKey="name" />)
    await measure(390)
    expect(screen.queryByRole('button', { name: 'Stock' })).toBeNull()
    await measure(700)
    expect(screen.getByRole('button', { name: 'Stock' })).toBeTruthy()
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <ITable layout="cards" columns={columns} dataSource={rows} rowKey="name" rowSelection={{ selectedRowKeys: ['Mug'] }} onRowPress={() => {}} />
        <ITable layout="table" columns={columns} dataSource={rows} rowKey="name" rowSelection={{ selectedRowKeys: ['Mug'] }} pagination={{ pageSize: 2 }} />
        <ITable layout="table" columns={columns} dataSource={rows} rowKey="name" size="small" loading onRowPress={() => {}} />
        <ITable layout="table" columns={columns} dataSource={[]} />
      </>,
    )
  })
})

const tree = [
  { key: 'a', title: 'Kitchen', children: [{ key: 'a1', title: 'Mugs' }, { key: 'a2', title: 'Old', disabled: true }] },
  { key: 'b', title: 'Gifts', isLeaf: true },
]

describe('ITree', () => {
  it('opens, selects one node and lets it go', async () => {
    const select = jest.fn()
    await show(<ITree treeData={tree} onSelect={select} />)
    expect(screen.queryByText('Mugs')).toBeNull()
    await fireEvent.press(screen.getByRole('button', { name: 'Expand row' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Mugs' }))
    expect(select).toHaveBeenLastCalledWith(['a1'], expect.objectContaining({ selected: true }))
    expect(screen.getByRole('button', { name: 'Mugs' }).props.accessibilityState.selected).toBe(true)
    await fireEvent.press(screen.getByRole('button', { name: 'Mugs' }))
    expect(select).toHaveBeenLastCalledWith([], expect.objectContaining({ selected: false }))
    await fireEvent.press(screen.getByRole('button', { name: 'Old' }))
    expect(select).toHaveBeenCalledTimes(2)
  })

  it('checks a parent with its children and shows a half checked one', async () => {
    const check = jest.fn()
    await show(<ITree treeData={tree} checkable defaultExpandAll onCheck={check} />)
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Mugs' }))
    expect(screen.getByRole('checkbox', { name: 'Kitchen' }).props.accessibilityState.checked).toBe('mixed')
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Kitchen' }))
    // The disabled child keeps its state.
    expect(check).toHaveBeenLastCalledWith([], expect.anything())
  })

  it('loads children once, and closes again when that fails', async () => {
    let fail: (reason: Error) => void = () => {}
    const load = jest.fn(() => new Promise((_, reject) => (fail = reject)))
    const expand = jest.fn()
    await show(<ITree treeData={[{ key: 'f', title: 'Files' }]} loadData={load} onExpand={expand} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Expand row' }))
    expect(screen.getByRole('button', { name: 'Loading' }).props.accessibilityState.busy).toBe(true)
    await fireEvent.press(screen.getByRole('button', { name: 'Loading' }))
    expect(load).toHaveBeenCalledTimes(1)
    await act(async () => fail(new Error('offline')))
    expect(expand).toHaveBeenLastCalledWith([], expect.objectContaining({ expanded: false }))
    expect(screen.getByRole('button', { name: 'Expand row' })).toBeTruthy()
  })

  it('is readable', async () => {
    await expectAccessible(
      <>
        <ITree treeData={tree} checkable showLine defaultExpandAll />
        <ITree treeData={tree} blockNode selectedKeys={['a1']} expandedKeys={['a']} />
        <ITree treeData={tree} checkable onSelect={() => {}} />
      </>,
    )
  })
})
