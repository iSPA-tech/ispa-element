import '@ispa-tech/element-css/collapse.css'
import { ICollapse } from '@ispa-tech/element-react'

// React only: the looks without page styles inside, for the check on a page without Tailwind.
export default function CollapseLooks() {
  const items = [
    { key: 'a', header: 'Shipping', extra: '2 days', content: 'Ships in two days.' },
    { key: 'b', header: 'Returns', content: 'Thirty days to return.' },
  ]
  // The size the content inherits is the page's, so both pages are given the same one.
  return (
    <div className="p-6" style={{ fontSize: 16, lineHeight: 1.5, color: 'var(--color-ink)' }}>
      <ICollapse items={items} defaultValue={['a']} style={{ width: 320 }} data-gate-target />
      <ICollapse items={items} defaultValue={['a']} size="xs" bordered={false} style={{ width: 320 }} data-gate-target />
      <ICollapse items={items} defaultValue={['a']} size="lg" style={{ width: 320 }} data-gate-target />
      <ICollapse items={items} defaultValue={['a']} ghost accordion style={{ width: 320 }} data-gate-target />
    </div>
  )
}
