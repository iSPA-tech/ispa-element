import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/input.css'
import { IButton, IInput } from '@ispa-tech/element-react'
import { useState } from 'react'

const sizes = ['xs', 'sm', 'base', 'md', 'lg']
// The page of the `hostile` check has no utilities, and the targets are moved out of their sections.
const Target = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column' }} data-gate-target>
    {children}
  </div>
)
const people = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12,5.5A3.5,3.5 0 0,1 15.5,9A3.5,3.5 0 0,1 12,12.5A3.5,3.5 0 0,1 8.5,9A3.5,3.5 0 0,1 12,5.5M5,8C5.56,8 6.08,8.15 6.53,8.42C6.38,9.85 6.8,11.27 7.66,12.38C7.16,13.34 6.16,14 5,14A3,3 0 0,1 2,11A3,3 0 0,1 5,8M19,8A3,3 0 0,1 22,11A3,3 0 0,1 19,14C17.84,14 16.84,13.34 16.34,12.38C17.2,11.27 17.62,9.85 17.47,8.42C17.92,8.15 18.44,8 19,8M5.5,18.25C5.5,16.18 8.41,14.5 12,14.5C15.59,14.5 18.5,16.18 18.5,18.25V20H5.5V18.25M0,20V18.5C0,17.11 1.89,15.94 4.45,15.6C3.86,16.28 3.5,17.22 3.5,18.25V20H0M24,20H20.5V18.25C20.5,17.22 20.14,16.28 19.55,15.6C22.11,15.94 24,17.11 24,18.5V20Z" />
  </svg>
)

export default function InputBasic() {
  const [searched, setSearched] = useState('')
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="input-basic">
        <h2 id="input-basic" className="text-sm font-semibold">Text, with clear and count</h2>
        <IInput defaultValue="Amelia Carter" aria-label="Full name" allowClear showCount maxLength={60} data-testid="name" />
        <IInput type="email" placeholder="name@example.com" aria-label="Email" autoComplete="off" />
      </section>

      <section className="space-y-2" aria-labelledby="input-password">
        <h2 id="input-password" className="text-sm font-semibold">Password and search</h2>
        <IInput defaultValue="correct horse" type="password" aria-label="Password" autoComplete="new-password" data-testid="password" />
        <IInput type="search" allowClear placeholder="Search posts" aria-label="Search posts" data-testid="search" onSearch={setSearched} />
        <p className="text-sm text-ink-muted" data-testid="searched">{`Searched: ${searched}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="input-addons">
        <h2 id="input-addons" className="text-sm font-semibold">Prefix, suffix and addons</h2>
        <Target>
          <IInput defaultValue="newschool" addonBefore="https://" addonAfter=".org" aria-label="Site address" />
        </Target>
        <IInput defaultValue="Hi there 👋" aria-label="Short bio" showCount prefix={people} suffix={<span className="text-xs">optional</span>} />
      </section>

      <section className="space-y-2" aria-labelledby="input-states">
        <h2 id="input-states" className="text-sm font-semibold">States</h2>
        <IInput value="Cannot edit" disabled aria-label="Disabled" />
        <IInput value="Read only" readOnly aria-label="Read only" />
        <IInput defaultValue="not-an-email" status="error" aria-label="With an error" aria-describedby="input-error" />
        <p id="input-error" className="text-xs text-danger-ink">Enter a valid email address.</p>
        <Target>
          <IInput defaultValue="Almost full" status="warning" aria-label="With a warning" />
        </Target>
      </section>

      <section className="space-y-2" aria-labelledby="input-sizes">
        <h2 id="input-sizes" className="text-sm font-semibold">Sizes, level with the buttons</h2>
        {sizes.map((size) => (
          <div key={size} className="flex items-center gap-2" data-row={size}>
            <IInput defaultValue={size} size={size} aria-label={`Size ${size}`} className="w-40" />
            <IButton size={size} variant="primary">Save</IButton>
          </div>
        ))}
      </section>
    </div>
  )
}
