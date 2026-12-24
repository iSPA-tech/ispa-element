import '@ispa-tech/element-css/collapse.css'
import { ICollapse } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function CollapseBasic() {
  const [open, setOpen] = useState(['a'])
  const [one, setOne] = useState(['x'])
  return (
    <div className="space-y-8 p-6">
      <section className="space-y-2" aria-labelledby="collapse-multi">
        <h2 id="collapse-multi" className="text-sm font-semibold">Several open</h2>
        <ICollapse
          value={open}
          onChange={setOpen}
          items={[
            { key: 'a', header: 'Shipping', content: <p className="text-sm">Ships in two days.</p> },
            { key: 'b', header: 'Billing', extra: <span className="text-xs text-ink-muted">3 invoices</span>, content: <p className="text-sm">Invoices are monthly.</p> },
            { key: 'c', header: 'Returns', content: <p className="text-sm">Thirty days to return.</p> },
          ]}
        />
        <p className="text-sm text-ink-muted" data-testid="open">Open: {open.join(',') || 'none'}</p>
      </section>

      <section className="space-y-2" aria-labelledby="collapse-accordion">
        <h2 id="collapse-accordion" className="text-sm font-semibold">Accordion, ghost</h2>
        <ICollapse
          value={one}
          onChange={setOne}
          accordion
          ghost
          items={[
            { key: 'x', header: 'First', content: <p className="text-sm">First body.</p> },
            { key: 'y', header: 'Second', content: <p className="text-sm">Second body.</p> },
          ]}
        />
        <p className="text-sm text-ink-muted" data-testid="one">Open: {one[0] ?? 'none'}</p>
      </section>
    </div>
  )
}
