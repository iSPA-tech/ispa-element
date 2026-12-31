import { IActionBar, IAlert, IButton, IEmpty, IInput, IModal, IPopconfirm, ISelect, ITable, ITag, type ITableColumn } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from '../api'
import { useNotify } from '../components/notify'
import { ProductForm } from '../components/ProductForm'
import {
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  formatMoney,
  MESSAGES,
  PAGE_SIZE,
  readQuery,
  STATUS_COLORS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  writeQuery,
  type ListQuery,
  type Product,
  type SortKey,
  type SortOrder,
} from '../domain'
import { PlusIcon } from '../icons'
import { useLoader } from '../use-loader'
import { useMediaQuery } from '../use-media-query'
import { useTitle } from '../use-title'

export function ProductsPage() {
  useTitle('Products')
  const notify = useNotify()
  const navigate = useNavigate()

  // The applied query lives in the address, so a reload, a link, Back and Forward keep it.
  const [params, setParams] = useSearchParams()
  const query = readQuery((key) => params.get(key))
  const apply = (change: Partial<ListQuery>) => setParams(writeQuery({ ...query, page: 1, ...change }))
  const [search, setSearch] = useState(query.q)
  useEffect(() => setSearch(query.q), [query.q])

  const { data, loading, failed, reload } = useLoader(JSON.stringify(query), () => api.list(query))
  const rows = data?.rows ?? []
  const total = data?.total ?? 0
  const filtered = Boolean(query.q || query.category || query.status)
  // A page past the end, for example after its last row was deleted.
  useEffect(() => {
    if (data && !data.rows.length && data.total) setParams(writeQuery({ ...query, page: Math.ceil(data.total / PAGE_SIZE) }), { replace: true })
  }, [data])
  function clearFilters() {
    setSearch('')
    apply({ q: '', category: '', status: '' })
  }

  const [selected, setSelected] = useState<string[]>([])
  useEffect(() => setSelected([]), [query.q, query.category, query.status])

  const region = useRef<HTMLElement>(null)
  async function remove(ids: string[]) {
    try {
      await api.remove(ids)
    } catch (error) {
      notify(MESSAGES.deleteFailed, 'danger')
      throw error // the confirmation stays open
    }
    notify(ids.length === 1 ? 'Product deleted' : `${ids.length} products deleted`)
    setSelected((last) => last.filter((id) => !ids.includes(id)))
    await reload(true)
    // The button that asked goes away with its row, after this answer has been drawn.
    setTimeout(() => region.current?.focus())
  }

  /** The bulk delete question. The React package has no `confirm()`, so it is a modal of the page. */
  const [asking, setAsking] = useState(false)
  const [deleting, setDeleting] = useState(false)
  async function removeSelected() {
    setDeleting(true)
    try {
      await remove([...selected])
      setAsking(false)
    } catch {
      // The message is shown and the question stays.
    } finally {
      setDeleting(false)
    }
  }

  /** `undefined` is closed, `null` a new product. */
  const [editing, setEditing] = useState<string | null>()
  const busy = useRef(false)
  const closeDialog = () => {
    // While a save runs its answer is still on the way.
    if (!busy.current) setEditing(undefined)
  }
  function saved() {
    notify(editing === null ? 'Product created' : 'Product saved')
    setEditing(undefined)
    // Quiet, so the row that has the focus stays in place.
    void reload(true)
  }

  // ITable has no responsive columns, so they are chosen here with the breakpoints of the Vue application.
  const md = useMediaQuery('(min-width: 48rem)')
  const lg = useMediaQuery('(min-width: 64rem)')
  const xl = useMediaQuery('(min-width: 80rem)')
  const tag = (product: Product) => <ITag color={STATUS_COLORS[product.status]}>{STATUS_LABELS[product.status]}</ITag>
  const columns: Array<ITableColumn<Product>> = [
    {
      title: 'Name',
      dataIndex: 'name',
      sorter: true,
      render: (_, product) => (
        <>
          <Link to={`/products/${product.id}`} className="font-medium text-ink underline underline-offset-2 wrap-anywhere">
            {product.name}
          </Link>
          {!md && (
            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">
              {tag(product)}
              <span>{formatMoney(product.price)}</span>
              <span>{product.stock} in stock</span>
            </div>
          )}
        </>
      ),
    },
    ...(lg ? [{ title: 'SKU', dataIndex: 'sku' } satisfies ITableColumn<Product>] : []),
    ...(xl ? [{ title: 'Category', dataIndex: 'category', render: (_: unknown, product: Product) => CATEGORY_LABELS[product.category] } satisfies ITableColumn<Product>] : []),
    ...(md
      ? ([
          { title: 'Price', dataIndex: 'price', align: 'right', sorter: true, render: (_, product) => formatMoney(product.price) },
          { title: 'Stock', dataIndex: 'stock', align: 'right', sorter: true },
          { title: 'Status', dataIndex: 'status', render: (_, product) => tag(product) },
        ] satisfies Array<ITableColumn<Product>>)
      : []),
    {
      key: 'actions',
      title: 'Actions',
      align: 'right',
      render: (_, product) => (
        <div className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end">
          <IButton variant="text" size="sm" aria-label={`Edit ${product.name}`} onClick={() => setEditing(product.id)}>
            Edit
          </IButton>
          <IPopconfirm title={`Delete ${product.name}?`} description="This cannot be undone." okText="Delete" danger placement="left" onConfirm={() => remove([product.id])}>
            <IButton variant="text" size="sm" danger aria-label={`Delete ${product.name}`}>
              Delete
            </IButton>
          </IPopconfirm>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Products</h1>
        <div className="flex flex-wrap gap-2">
          <IButton onClick={() => void navigate('/products/new')}>Full form</IButton>
          <IButton variant="primary" icon={PlusIcon} onClick={() => setEditing(null)}>
            New product
          </IButton>
        </div>
      </div>

      <div role="search" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_12rem_12rem]">
        <IInput type="search" allowClear aria-label="Search products" placeholder="Name or SKU, then Enter" value={search} onChange={(e) => setSearch(e.target.value)} onSearch={(q) => apply({ q })} />
        <ISelect aria-label="Category" value={query.category} options={[{ value: '', label: 'All categories' }, ...CATEGORY_OPTIONS]} onChange={(value) => apply({ category: (value ?? '') as ListQuery['category'] })} />
        <ISelect aria-label="Status" value={query.status} options={[{ value: '', label: 'All statuses' }, ...STATUS_OPTIONS]} onChange={(value) => apply({ status: (value ?? '') as ListQuery['status'] })} />
      </div>
      <p className="mt-3 text-sm text-ink-muted" role="status" data-testid="count">
        {loading ? 'Loading products' : data ? `${total} ${total === 1 ? 'product' : 'products'}` : ''}
      </p>

      <section ref={region} aria-label="Product list" tabIndex={-1} className={`mt-3 ${selected.length ? 'pb-24' : ''}`}>
        {failed && (
          <IAlert variant="danger" className="mb-3" action={<IButton onClick={() => void reload()}>Retry</IButton>}>
            The products did not load.
          </IAlert>
        )}
        {(!failed || data) && (
          <div className="rounded-lg border border-border bg-surface">
            <ITable<Product>
              columns={columns}
              dataSource={rows}
              rowKey="id"
              size="middle"
              loading={loading}
              // One page needs no pager. ITable has no option for that.
              pagination={total > PAGE_SIZE ? { current: query.page, pageSize: PAGE_SIZE, total, showSizeChanger: false } : false}
              rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys as string[]) }}
              onChange={(pagination, _filters, sorter) => {
                const sort = (sorter.order ? sorter.field : '') as SortKey
                const order = (sorter.order ?? '') as SortOrder
                const sorted = sort !== query.sort || order !== query.order
                apply({ sort, order, page: sorted ? 1 : pagination.current })
              }}
              emptyText={
                loading ? (
                  <div className="py-8">Loading</div>
                ) : filtered ? (
                  <IEmpty title="No matching products" description="Change the search or the filters." action={<IButton onClick={clearFilters}>Clear filters</IButton>} />
                ) : (
                  <IEmpty title="No products yet" description="Add the first one with New product." />
                )
              }
            />
          </div>
        )}
      </section>

      <IActionBar
        open={selected.length > 0}
        variant="bulk"
        count={selected.length}
        actions={
          <>
            <IButton onClick={() => setSelected([])}>Clear selection</IButton>
            <IButton danger onClick={() => setAsking(true)}>
              Delete selected
            </IButton>
          </>
        }
      />

      <IModal
        open={asking}
        title={`Delete ${selected.length} ${selected.length === 1 ? 'product' : 'products'}?`}
        width={416}
        onClose={() => !deleting && setAsking(false)}
        footer={
          <>
            <IButton disabled={deleting} onClick={() => setAsking(false)}>
              Cancel
            </IButton>
            <IButton variant="primary" danger loading={deleting} onClick={() => void removeSelected()}>
              Delete
            </IButton>
          </>
        }
      >
        <p>This cannot be undone.</p>
      </IModal>

      <IModal open={editing !== undefined} title={editing === null ? 'New product' : 'Edit product'} width={640} footer={null} onClose={closeDialog}>
        {editing !== undefined && <ProductForm productId={editing} name="dialog" autoFocus busy={busy} onSaved={saved} onCancel={closeDialog} />}
      </IModal>
    </>
  )
}
