import '@ispa-tech/element-css/spin.css'
import { ISpin } from '@ispa-tech/element-react'
import { useState } from 'react'
import { DemoButton } from '../demo'

export default function SpinBasic() {
  const [loading, setLoading] = useState(true)
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-3" aria-labelledby="spin-sizes">
        <h2 id="spin-sizes" className="text-sm font-semibold">Alone</h2>
        <div className="flex flex-wrap items-center gap-8">
          <ISpin size="small" />
          <ISpin />
          <ISpin size="large" />
          <ISpin tip="Loading orders" />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="spin-content">
        <h2 id="spin-content" className="text-sm font-semibold">Over content</h2>
        <ISpin spinning={loading} tip="Refreshing">
          <div className="i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0 max-w-md">
            <h3 className="text-sm font-semibold">Monthly report</h3>
            <p className="text-sm text-ink-muted">While it loads, the content is dimmed and cannot be used.</p>
            <DemoButton data-testid="inside">Download</DemoButton>
          </div>
        </ISpin>
        <DemoButton data-testid="toggle" onClick={() => setLoading(!loading)}>{loading ? 'Finish loading' : 'Load again'}</DemoButton>
      </section>
    </div>
  )
}
