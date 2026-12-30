import '@ispa-tech/element-css/pagination.css'
import '@ispa-tech/element-css/select.css'
import { IPagination } from '@ispa-tech/element-react'
import { useState } from 'react'

function List({ keep, title }: { keep: 'item' | 'page'; title: string }) {
  const [{ page, size }, setView] = useState({ page: 5, size: 10 })
  return (
    <section className="space-y-2" aria-label={title} data-keep={keep}>
      <h2 className="text-sm font-semibold">{title}</h2>
      <IPagination aria-label={title} current={page} pageSize={size} total={95} keepOnResize={keep} onChange={(next, per) => setView({ page: next, size: per })} />
      <p className="text-sm text-ink-muted" data-testid="log">{`Page ${page}, from item ${(page - 1) * size + 1}`}</p>
    </section>
  )
}

export default function PaginationResize() {
  return (
    <div className="space-y-6 p-6">
      <p className="text-sm text-ink-muted">After a new page size, the first list keeps its first item on screen and the second keeps the number of its page while that page exists.</p>
      <List keep="item" title="Keeps the first item" />
      <List keep="page" title="Keeps the page" />
    </div>
  )
}
