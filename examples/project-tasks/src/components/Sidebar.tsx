import { IButton, ISelect } from '@ispa-tech/element-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { api } from '../api'
import { SIMULATE_LABELS, type SimulateMode } from '../data/api'
import { ME } from '../data/seed'
import { MineIcon, OverviewIcon, ProjectsIcon, TasksIcon } from '../icons'
import { askDemoEmpty, askDemoReset } from '../use-demo-reset'
import { AboutLinks } from './AboutLinks'

const MINE = `/tasks?assignee=${ME}`
const LINKS = [
  { to: '/', label: 'Overview', icon: OverviewIcon },
  { to: MINE, label: 'My tasks', icon: MineIcon },
  { to: '/tasks', label: 'All tasks', icon: TasksIcon },
  { to: '/projects', label: 'Projects', icon: ProjectsIcon },
]
const MODES = (Object.keys(SIMULATE_LABELS) as SimulateMode[]).map((value) => ({ value, label: SIMULATE_LABELS[value] }))

/** The navigation and the demo tools: at the side, or in the menu of a small screen. */
export function Sidebar({ onNavigate, onChanged, className = '' }: { onNavigate?: () => void; onChanged: () => void; className?: string }) {
  const { pathname, search } = useLocation()
  const mine = pathname === '/tasks' && new URLSearchParams(search).get('assignee') === ME
  const isCurrent = (to: string) => (to === MINE ? mine : to === '/' ? pathname === '/' : !mine && (pathname === to || pathname.startsWith(`${to}/`)))
  const [mode, setMode] = useState(api.mode)

  return (
    <div className={`flex flex-col gap-6 ${className}`}>
      <nav aria-label="Main">
        <ul role="list" className="space-y-1">
          {LINKS.map(({ to, label, icon }) => (
            <li key={to}>
              <Link
                to={to}
                aria-current={isCurrent(to) ? 'page' : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium ${isCurrent(to) ? 'bg-surface-hover text-ink' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'}`}
                onClick={onNavigate}
              >
                {icon}
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-label="Demo tools" className="mt-auto space-y-2 border-t border-border px-2 pt-4">
        <p className="text-xs font-semibold text-ink-muted">Demo tools</p>
        <ISelect<SimulateMode>
          className="w-full"
          aria-label="Simulated server"
          value={mode}
          options={MODES}
          onChange={(next = 'normal') => {
            setMode(next)
            api.setMode(next)
            onChanged()
          }}
        />
        <IButton block onClick={() => askDemoEmpty(onChanged)}>
          Start empty
        </IButton>
        <IButton block onClick={() => askDemoReset(onChanged)}>
          Reset demo data
        </IButton>
      </section>
      <AboutLinks className="px-2" />
    </div>
  )
}
