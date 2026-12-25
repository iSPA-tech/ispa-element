import '@ispa-tech/element-css/badge.css'
import '@ispa-tech/element-css/button.css'
import { useState } from 'react'
import { IBadge, IButton } from '@ispa-tech/element-react'

const variants = ['default', 'secondary', 'primary', 'success', 'warning', 'danger', 'info']
const all = ['Read posts', 'Edit posts', 'Publish posts', 'Manage users']

// The Vue example, element for element: the parity run compares the two pages pixel for pixel. `data-gate-target` marks what the
// `hostile` check compares.
export default function BadgeBasic() {
  const [permissions, setPermissions] = useState(all)
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="badge-variants">
        <h2 id="badge-variants" className="text-sm font-semibold">Variants</h2>
        <p className="flex flex-wrap items-center gap-2">
          {variants.map((v) => <IBadge key={v} variant={v} data-gate-target>{v}</IBadge>)}
        </p>
        <p className="flex flex-wrap items-center gap-2">
          {variants.map((v) => <IBadge key={v} variant={v} dot data-gate-target>{v}</IBadge>)}
        </p>
      </section>

      <section className="space-y-2" aria-labelledby="badge-sizes">
        <h2 id="badge-sizes" className="text-sm font-semibold">Sizes</h2>
        <p className="flex flex-wrap items-center gap-2">
          <IBadge size="sm" variant="success" data-gate-target>Active (sm)</IBadge>
          <IBadge variant="success" data-gate-target>Active (md)</IBadge>
          <IBadge size="lg" variant="success" data-gate-target>Active (lg)</IBadge>
          <IBadge size="lg" variant="warning" dot data-gate-target>Inactive (lg, dot)</IBadge>
        </p>
      </section>

      <section className="space-y-2" aria-labelledby="badge-remove">
        <h2 id="badge-remove" className="text-sm font-semibold">Removable</h2>
        <p className="text-sm text-ink-muted">The page removes the badge when its button is activated.</p>
        <ul className="flex flex-wrap items-center gap-2" aria-label="Permissions of the Editor role">
          {permissions.map((name) => (
            <li key={name}>
              <IBadge variant="primary" dismissible data-gate-target onDismiss={() => setPermissions(permissions.filter((p) => p !== name))}>{name}</IBadge>
            </li>
          ))}
        </ul>
        {permissions.length === 0 && <p className="text-sm text-ink-muted">This role has no permissions.</p>}
        <IButton size="sm" onClick={() => setPermissions(all)}>Restore permissions</IButton>
      </section>
    </div>
  )
}
