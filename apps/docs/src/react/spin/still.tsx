import '@ispa-tech/element-css/spin.css'
import { ISpin } from '@ispa-tech/element-react'

// React only: rings that stand still, so that two pictures of them can be compared.
export default function SpinStill() {
  return (
    <div className="flex flex-wrap items-start gap-8 p-6" style={{ fontSize: 16, lineHeight: 1.5, color: 'var(--color-ink)' }}>
      <style>{'.ispa-spin__indicator { animation: none !important; }'}</style>
      <ISpin size="small" data-gate-target />
      <ISpin data-gate-target />
      <ISpin size="large" data-gate-target />
      <ISpin tip="Loading orders" data-gate-target />
      <ISpin tip="Refreshing" style={{ width: 240, height: 96 }} data-gate-target>
        <div>Content</div>
      </ISpin>
    </div>
  )
}
