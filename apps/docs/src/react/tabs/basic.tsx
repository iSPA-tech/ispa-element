import '@ispa-tech/element-css/tabs.css'
import { ITabs } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function TabsBasic() {
  const [tab, setTab] = useState('profile')
  const [changes, setChanges] = useState(0)
  return (
    <div className="space-y-8 p-6">
      <section className="space-y-2" aria-labelledby="tabs-line">
        <h2 id="tabs-line" className="text-sm font-semibold">Line tabs, one disabled</h2>
        <ITabs
          aria-label="Account sections"
          activeKey={tab}
          onChange={(key) => {
            setTab(key)
            setChanges((n) => n + 1)
          }}
          items={[
            {
              key: 'profile',
              label: 'Profile',
              children: (
                <>
                  <p data-testid="body-profile" className="text-sm">Profile settings.</p>
                  <label className="mt-2 block text-sm">Draft <input className="ml-2 rounded border border-border px-2 py-1" data-testid="draft" /></label>
                </>
              ),
            },
            { key: 'billing', label: 'Billing', disabled: true, children: <p className="text-sm">Billing settings.</p> },
            { key: 'security', label: 'Security', children: <p data-testid="body-security" className="text-sm">Security settings.</p> },
            {
              key: 'team',
              label: (
                <>
                  Team <span className="ml-1 rounded-full bg-primary-soft px-1.5 text-xs">3</span>
                </>
              ),
              children: <p data-testid="body-team" className="text-sm">Team members.</p>,
            },
          ]}
        />
        <p className="text-sm text-ink-muted" data-testid="state">{`Chosen: ${tab}, changes: ${changes}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="tabs-card">
        <h2 id="tabs-card" className="text-sm font-semibold">Card tabs, large</h2>
        <ITabs
          data-gate-target
          type="card"
          size="lg"
          aria-label="Report views"
          style={{ fontSize: 14, lineHeight: '20px', color: 'var(--color-ink)' }}
          items={[
            { key: 'a', label: 'Overview', children: <p className="text-sm" style={{ margin: 0, color: 'inherit' }}>Overview body.</p> },
            { key: 'b', label: 'Details', children: <p className="text-sm" style={{ margin: 0, color: 'inherit' }}>Details body.</p> },
          ]}
        />
      </section>
    </div>
  )
}
