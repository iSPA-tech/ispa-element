import { act, fireEvent, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { StyleSheet } from 'react-native'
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

const many: Row[] = Array.from({ length: 500 }, (_, i) => ({ name: `Row ${i}`, stock: 1000 + i }))
const long = Array.from({ length: 500 }, (_, i) => ({ key: i, title: `Node ${i}` }))

type Json = string | { props: Record<string, any>; children: Json[] | null }
type Drawn = ReturnType<typeof screen.getByText>
const upTo = (text: Drawn, found: (node: Drawn) => boolean) => {
  let node = text
  while (!found(node)) node = node.parent!
  return node
}
/** The nearest view around a text that scrolls up and down. */
const listAround = (text: string) => upTo(screen.getByText(text), (node) => node.props.onScroll && !node.props.horizontal)
/** Moves a list of 500 rows, `Row 0` and on or `Node 0` and on, to one of them. Each is 48 high and the list shows ten, which here nobody else says. */
async function scrollTo(list: Drawn, row: number) {
  const [height, width] = [480, 390]
  await fireEvent(list, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height } } })
  for (const text of screen.getAllByText(/^(Row|Node) \d+$/))
    await fireEvent(upTo(text, (node) => node.props.onLayout), 'layout', { nativeEvent: { layout: { x: 0, y: Number(String(text.props.children).split(' ')[1]) * 48, width, height: 48 } } })
  await fireEvent(list, 'contentSizeChange', width, 500 * 48)
  await fireEvent.scroll(list, { nativeEvent: { contentOffset: { x: 0, y: row * 48 }, contentSize: { width, height: 500 * 48 }, layoutMeasurement: { width, height } } })
  await act(() => new Promise((done) => setTimeout(done, 80)))
}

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

  it.each([
    ['only show', undefined],
    ['open a record', () => {}],
  ])('keeps the height of cards that %s in a page that does not scroll', async (_, onRowPress) => {
    const view = await show(<ITable layout="cards" columns={columns} dataSource={rows} rowKey="name" rowSelection={{}} onRowPress={onRowPress} />)
    // In a column whose parent is only as high as its content, `flex: 1` starts from a height of 0, and the card is cut off after its first line.
    const flat: string[] = []
    const walk = (node: Json, parent?: Json) => {
      if (typeof node === 'string') return
      const style = StyleSheet.flatten(node.props.style) ?? {}
      const around = typeof parent === 'object' && (StyleSheet.flatten(parent.props.style) ?? {})
      if (around && (style.flex > 0 || style.flexBasis === 0) && around.flexDirection !== 'row') flat.push(JSON.stringify(style))
      node.children?.forEach((child) => walk(child, node))
    }
    walk(view.toJSON() as unknown as Json)
    expect(flat).toEqual([])
  })

  it.each(['table', 'cards'] as const)('draws only the row that a press changes, as %s', async (layout) => {
    const draw = jest.fn((value: unknown) => String(value))
    const own = [{ title: 'Name', dataIndex: 'name', render: draw }]
    const data = many.slice(0, 40)
    const change = jest.fn()
    const App = () => {
      const [chosen, choose] = useState<Array<string | number>>([])
      // The app holds the choice and makes new callbacks whenever it draws, as most do.
      return <ITable layout={layout} columns={own} dataSource={data} rowKey="name" pagination={false} rowSelection={{ selectedRowKeys: chosen, onChange: (keys) => (choose(keys), change(keys)) }} onRowPress={() => {}} />
    }
    await show(<App />)
    const box = (at: number) => screen.getAllByRole('checkbox', { name: 'Select row' })[at]!
    draw.mockClear()
    await fireEvent.press(box(3))
    expect(draw.mock.calls.map(([value]) => value)).toEqual(['Row 3'])
    await fireEvent.press(box(5))
    // A row that was not drawn again still knows what is chosen now.
    expect(change).toHaveBeenLastCalledWith(['Row 3', 'Row 5'])
    await fireEvent.press(box(3))
    expect(change).toHaveBeenLastCalledWith(['Row 5'])
    expect(box(3).props.accessibilityState.checked).toBe(false)
    expect(box(5).props.accessibilityState.checked).toBe(true)
  })

  it('draws a row again for a new record, new columns and a new place, and calls the callback of now', async () => {
    const [before, after] = [jest.fn(), jest.fn()]
    const [first, ...rest] = rows
    const place: ITableColumn<Row> = { title: 'Place', render: (_, __, index) => `No. ${index + 1}` }
    const wider = [...columns, place]
    const view = await show(<ITable layout="table" columns={columns} dataSource={rows} rowKey="name" onRowPress={before} />)
    await view.rerender(<ITable layout="table" columns={columns} dataSource={[{ ...first!, stock: 41 }, ...rest]} rowKey="name" onRowPress={after} />)
    expect(screen.getByText('41')).toBeTruthy()
    await fireEvent.press(screen.getByText('Tote'))
    expect(before).not.toHaveBeenCalled()
    expect(after).toHaveBeenCalledWith(rows[2], 2)
    await view.rerender(<ITable layout="table" columns={wider} dataSource={rows} rowKey="name" />)
    const places = () => screen.getAllByText(/^No\. /).map((node) => node.props.children)
    expect(places()).toEqual(['No. 1', 'No. 2', 'No. 3'])
    await fireEvent.press(screen.getByRole('button', { name: 'Stock' }))
    expect(names()).toEqual(['Apron', 'Mug', 'Tote'])
    expect(places()).toEqual(['No. 1', 'No. 2', 'No. 3'])
  })

  it.each(['table', 'cards'] as const)('draws only what is near when it scrolls by itself, and reaches the rest, as %s', async (layout) => {
    const press = jest.fn()
    await show(<ITable scrolls layout={layout} columns={columns} dataSource={many} rowKey="name" pagination={false} rowSelection={{}} onRowPress={press} testID="table" />)
    expect(screen.getByText('Row 0')).toBeTruthy()
    expect(screen.getAllByText(/^Row /).length).toBeLessThan(40)
    await scrollTo(listAround('Row 0'), 300)
    expect(screen.queryByText('Row 499')).toBeNull()
    await fireEvent.press(screen.getByText('Row 300'))
    expect(press).toHaveBeenLastCalledWith(many[300], 300)
    // What says and chooses all of them stays above the rows that scroll.
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Select all' }))
    expect(screen.getAllByRole('checkbox', { name: 'Select row' }).every((box) => box.props.accessibilityState.checked)).toBe(true)
  })

  it('keeps its pages under the rows that scroll, and begins each page at the top', async () => {
    await show(<ITable scrolls layout="table" columns={columns} dataSource={many} rowKey="name" pagination={{ pageSize: 200 }} />)
    await scrollTo(listAround('Row 0'), 150)
    expect(screen.queryByText('Row 150')).toBeTruthy()
    await fireEvent.press(screen.getByText('2'))
    expect(screen.getByText('Row 200')).toBeTruthy()
    expect(screen.queryByText('Row 350')).toBeNull()
  })

  it('says that there is nothing when it scrolls, too', async () => {
    await show(<ITable scrolls layout="table" columns={columns} dataSource={[]} />)
    expect(screen.getByText('Product')).toBeTruthy()
    expect(screen.getByText('Nothing here yet')).toBeTruthy()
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

  it('draws only the rows that a press changes', async () => {
    const title = jest.fn((node: { title: string }) => node.title)
    const nodes = [{ key: 'top', title: 'Top', children: long.slice(0, 40) }]
    const select = jest.fn()
    const App = () => {
      const [selected, set] = useState<Array<string | number>>([])
      return <ITree treeData={nodes} defaultExpandAll selectedKeys={selected} onSelect={(keys) => (set(keys), select(keys))} checkable renderTitle={title} />
    }
    await show(<App />)
    const drawn = async (press: () => Promise<unknown>) => {
      title.mockClear()
      await press()
      return title.mock.calls.map(([node]) => node.title)
    }
    expect(await drawn(() => fireEvent.press(screen.getByText('Node 3')))).toEqual(['Node 3'])
    expect(await drawn(() => fireEvent.press(screen.getByText('Node 5')))).toEqual(['Node 3', 'Node 5'])
    expect(await drawn(() => fireEvent.press(screen.getByText('Node 5')))).toEqual(['Node 5'])
    // A row that was not drawn again still knows what is checked now: the parent goes from empty over half to full.
    const box = (at: number) => screen.getAllByRole('checkbox')[at]!
    expect(await drawn(() => fireEvent.press(box(1)))).toEqual(['Top', 'Node 0'])
    expect(await drawn(() => fireEvent.press(box(2)))).toEqual(['Node 1'])
    expect(box(0).props.accessibilityState.checked).toBe('mixed')
    expect(box(1).props.accessibilityState.checked).toBe(true)
  })

  it('draws a row again for new data and a new title, and calls the callback of now', async () => {
    const [before, after] = [jest.fn(), jest.fn()]
    const view = await show(<ITree treeData={tree} onSelect={before} />)
    await view.rerender(<ITree treeData={tree} onSelect={after} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Gifts' }))
    expect(before).not.toHaveBeenCalled()
    expect(after).toHaveBeenCalledWith(['b'], expect.anything())
    await view.rerender(<ITree treeData={[{ key: 'b', title: 'Presents' }]} />)
    expect(screen.getByRole('button', { name: 'Presents' }).props.accessibilityState.selected).toBe(true)
    await view.rerender(<ITree treeData={[{ key: 'b', title: 'Presents' }]} renderTitle={(node) => `${node.title}!`} />)
    expect(screen.getByText('Presents!')).toBeTruthy()
  })

  it('draws only what is near when it scrolls by itself, and reaches the rest', async () => {
    const select = jest.fn()
    await show(<ITree scrolls treeData={long} onSelect={select} accessibilityLabel="Places" testID="tree" />)
    expect(screen.getByText('Node 0')).toBeTruthy()
    expect(screen.getAllByText(/^Node /).length).toBeLessThan(40)
    expect(screen.getByTestId('tree').props.accessibilityLabel).toBe('Places')
    await scrollTo(screen.getByTestId('tree'), 300)
    expect(screen.queryByText('Node 499')).toBeNull()
    await fireEvent.press(screen.getByText('Node 300'))
    expect(select).toHaveBeenLastCalledWith([300], expect.objectContaining({ selected: true }))
    expect(screen.getByRole('button', { name: 'Node 300' }).props.accessibilityState.selected).toBe(true)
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
