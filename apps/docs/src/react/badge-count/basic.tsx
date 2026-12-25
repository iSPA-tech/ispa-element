import '@ispa-tech/element-css/badge-count.css'
import '@ispa-tech/element-css/button.css'
import { IBadgeCount, IButton } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function BadgeCountBasic() {
  const [unread, setUnread] = useState(8)

  return (
    <div className="space-y-6 p-6">
      <section className="space-y-3" aria-labelledby="badge-count-corner">
        <h2 id="badge-count-corner" className="text-sm font-semibold">On a corner</h2>
        <div className="flex flex-wrap items-center gap-8 pt-2">
          <IBadgeCount count={unread}>
            <IButton size="md" aria-label="Inbox, unread">Inbox</IButton>
          </IBadgeCount>
          <IBadgeCount count={120}>
            <IButton size="md">Comments</IButton>
          </IBadgeCount>
          <IBadgeCount count={1200} overflowCount={999}>
            <IButton size="md">Orders</IButton>
          </IBadgeCount>
          <IBadgeCount count={0} showZero>
            <IButton size="md">Drafts</IButton>
          </IBadgeCount>
          <IBadgeCount dot>
            <IButton size="md">Updates</IButton>
          </IBadgeCount>
        </div>
        <div className="flex flex-wrap gap-2">
          <IButton size="sm" onClick={() => setUnread((n) => n + 95)}>Add 95 unread</IButton>
          <IButton size="sm" variant="ghost" onClick={() => setUnread(0)}>Mark all read</IButton>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="badge-count-inline">
        <h2 id="badge-count-inline" className="text-sm font-semibold">Alone, and as a status</h2>
        <div className="flex flex-wrap items-center gap-6">
          <span className="text-sm">
            {'Waiting '}
            <IBadgeCount data-gate-target count={5} />
          </span>
          <IBadgeCount data-gate-target status="success" text="Enabled" />
          <IBadgeCount data-gate-target status="processing" text="Running" />
          <IBadgeCount data-gate-target status="warning" text="Degraded" />
          <IBadgeCount data-gate-target status="error" text="Stopped" />
          <IBadgeCount data-gate-target status="default" text="Off" />
        </div>
      </section>
    </div>
  )
}
