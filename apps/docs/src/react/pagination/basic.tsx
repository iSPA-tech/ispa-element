import '@ispa-tech/element-css/input.css'
import '@ispa-tech/element-css/pagination.css'
import '@ispa-tech/element-css/select.css'
import { IPagination } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function PaginationBasic() {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [small, setSmall] = useState(6)
  const [log, setLog] = useState('Nothing yet')
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="pagination-basic">
        <h2 id="pagination-basic" className="text-sm font-semibold">Pages, size changer and total</h2>
        <IPagination
          current={page}
          pageSize={perPage}
          total={500}
          showSizeChanger
          showTotal={(total, range) => `${range[0]}-${range[1]} of ${total}`}
          onChange={(next, size) => {
            setPage(next)
            setPerPage(size)
            setLog(`change ${next} ${size}`)
          }}
        />
        <p className="text-sm text-ink-muted" data-testid="log">{log}</p>
      </section>

      <section className="space-y-2" aria-labelledby="pagination-small">
        <h2 id="pagination-small" className="text-sm font-semibold">Small, fewer items, and simple</h2>
        <IPagination data-gate-target current={small} onChange={setSmall} total={200} size="xs" showLessItems />
        <IPagination current={2} total={50} size="xs" simple />
      </section>
    </div>
  )
}
