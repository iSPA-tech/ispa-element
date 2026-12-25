import '@ispa-tech/element-css/badge-count.css'
import { IBadgeCount } from '@ispa-tech/element-react'
import { useState } from 'react'
import { DemoButton } from '../demo'

export default function BadgeCountBasic() {
  const [unread, setUnread] = useState(8)

  return (
    <div className="space-y-6 p-6">
      <section className="space-y-3" aria-labelledby="badge-count-corner">
        <h2 id="badge-count-corner" className="text-sm font-semibold">On a corner</h2>
        <div className="flex flex-wrap items-center gap-8 pt-2">
          <IBadgeCount count={unread}>
            <DemoButton size="md" aria-label="Inbox, unread">Inbox</DemoButton>
          </IBadgeCount>
          <IBadgeCount count={120}>
            <DemoButton size="md">Comments</DemoButton>
          </IBadgeCount>
          <IBadgeCount count={1200} overflowCount={999}>
            <DemoButton size="md">Orders</DemoButton>
          </IBadgeCount>
          <IBadgeCount count={0} showZero>
            <DemoButton size="md">Drafts</DemoButton>
          </IBadgeCount>
          <IBadgeCount dot>
            <DemoButton size="md">Updates</DemoButton>
          </IBadgeCount>
        </div>
        <div className="flex flex-wrap gap-2">
          <DemoButton onClick={() => setUnread((n) => n + 95)}>Add 95 unread</DemoButton>
          <DemoButton look="ghost" onClick={() => setUnread(0)}>Mark all read</DemoButton>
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
