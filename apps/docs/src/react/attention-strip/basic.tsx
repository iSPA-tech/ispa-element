import '@ispa-tech/element-css/attention-strip.css'
import '@ispa-tech/element-css/button.css'
import { IAttentionStrip, IButton, type AttentionItem } from '@ispa-tech/element-react'
import { useState } from 'react'

const all: AttentionItem[] = [
  { key: 'posts_pending', href: '/?example=button/variants', count: 12, label: 'Posts awaiting review' },
  {
    key: 'core_backup_problem',
    href: '/?example=stat-tile/basic',
    count: true,
    tone: 'danger',
    label: 'Backups failing',
    description: 'The last successful backup is three days old.',
    action: 'Check backups',
    primary: true,
  },
  { key: 'comments_pending', href: '/?example=count/countup', count: 4, label: 'Comments awaiting review' },
  { key: 'orders_processing', href: '/?example=stat-tile/strip', count: 27, label: 'Orders in progress', action: 'Open orders' },
  { key: 'tokens_never_expire', href: '/?example=icon/basic', count: 2, label: 'Tokens never expire' },
  // A zero count is not shown.
  { key: 'contacts_unread', href: '/?example=box/basic', count: 0, label: 'Unread contact messages' },
]

export default function AttentionStripBasic() {
  const [handled, setHandled] = useState(false)

  return (
    <div className="space-y-4 p-6">
      <IAttentionStrip data-gate-target items={handled ? [] : all} />
      {handled && <p className="text-sm text-ink-muted">Nothing needs attention, so the panel is not rendered.</p>}

      <section className="space-y-2" aria-labelledby="attention-max">
        <h2 id="attention-max" className="text-sm font-semibold">Capped at two rows with max</h2>
        <IAttentionStrip data-gate-target items={all} max={2} />
      </section>

      <IButton size="sm" onClick={() => setHandled(!handled)}>{handled ? 'Bring the items back' : 'Handle everything'}</IButton>
    </div>
  )
}
