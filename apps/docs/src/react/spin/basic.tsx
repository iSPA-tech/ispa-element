import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/spin.css'
import { IButton, ISpin } from '@ispa-tech/element-react'
import { useState } from 'react'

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
            <IButton size="sm" data-testid="inside">Download</IButton>
          </div>
        </ISpin>
        <IButton size="sm" data-testid="toggle" onClick={() => setLoading(!loading)}>{loading ? 'Finish loading' : 'Load again'}</IButton>
      </section>
    </div>
  )
}
