// The frame of every screen: navigation at the side, or behind a menu button on a small screen.
import { IButton, IDrawer, ISelect } from '@ispa-tech/element-react'
import { useState, useSyncExternalStore } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router'
import { api } from './api'
import { ThemeToggle } from './components/ThemeToggle'
import { SIMULATE_LABELS, type SimulateMode } from './domain'
import { BoxIcon, HomeIcon, MenuIcon } from './icons'
import { DashboardPage } from './pages/DashboardPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProductFormPage } from './pages/ProductFormPage'
import { ProductsPage } from './pages/ProductsPage'

const links = [
  { to: '/', label: 'Dashboard', icon: HomeIcon },
  { to: '/products', label: 'Products', icon: BoxIcon },
]

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main">
      <ul role="list" className="space-y-1">
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.to === '/'}
              onClick={onNavigate}
              className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium ${isActive ? 'bg-surface-hover text-ink' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'}`}
            >
              {link.icon}
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

// The unstable check is a case of the Vue form only.
const modeOptions = (Object.keys(SIMULATE_LABELS) as SimulateMode[]).filter((value) => value !== 'unstable').map((value) => ({ value, label: SIMULATE_LABELS[value] }))

export function App() {
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const mode = useSyncExternalStore(api.subscribe, () => api.mode)

  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      <IDrawer open={menuOpen} placement="left" title="Element Admin" width={288} onClose={() => setMenuOpen(false)}>
        <SidebarNav onNavigate={() => setMenuOpen(false)} />
      </IDrawer>

      <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside aria-label="Sidebar" className="sticky top-0 h-dvh space-y-4 overflow-y-auto border-r border-border bg-surface p-4 max-lg:hidden">
          <p className="px-3 py-2 font-semibold">Element Admin</p>
          <SidebarNav />
        </aside>

        <div>
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-surface px-2 sm:px-4 lg:px-8">
            <IButton className="lg:hidden" variant="text" icon={MenuIcon} aria-label="Open menu" onClick={() => setMenuOpen(true)} />
            <ISelect<SimulateMode> className="ml-auto w-40 sm:w-48" aria-label="Simulate" value={mode} options={modeOptions} onChange={(value) => value && api.setMode(value)} />
            <ThemeToggle />
          </header>

          <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 outline-none sm:px-6 lg:px-8">
            <Routes key={location.pathname}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/new" element={<ProductFormPage />} />
              <Route path="/products/:id" element={<ProductFormPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
        </div>
      </div>
    </>
  )
}
