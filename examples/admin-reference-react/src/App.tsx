// Application shell, ported from Tailwind Plus "Sidebar with header".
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
    <nav aria-label="Main" className="flex flex-1 flex-col">
      <ul role="list" className="-mx-2 space-y-1">
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.to === '/'}
              onClick={onNavigate}
              className={({ isActive }) => `group flex gap-x-3 rounded-md p-2 text-sm/6 font-semibold ${isActive ? 'bg-surface-hover text-ink' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'}`}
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
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-60 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      <IDrawer open={menuOpen} placement="left" title="Element Admin" width={288} onClose={() => setMenuOpen(false)}>
        <SidebarNav onNavigate={() => setMenuOpen(false)} />
      </IDrawer>

      <aside aria-label="Sidebar" className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto border-r border-border bg-surface px-6 pb-4">
          <p className="flex h-16 shrink-0 items-center text-base font-semibold">Element Admin</p>
          <SidebarNav />
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-border bg-surface px-4 shadow-xs sm:gap-x-6 sm:px-6 lg:px-8">
          <IButton className="lg:hidden" variant="text" icon={MenuIcon} aria-label="Open menu" onClick={() => setMenuOpen(true)} />
          <div aria-hidden="true" className="h-6 w-px bg-border lg:hidden" />
          <div className="flex flex-1 items-center justify-end gap-x-3">
            <ISelect<SimulateMode> className="w-40 sm:w-48" aria-label="Simulate" value={mode} options={modeOptions} onChange={(value) => value && api.setMode(value)} />
            <ThemeToggle />
          </div>
        </header>

        <main id="main" tabIndex={-1} className="py-6 lg:py-10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <Routes key={location.pathname}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/new" element={<ProductFormPage />} />
              <Route path="/products/:id" element={<ProductFormPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </div>
        </main>
      </div>
    </>
  )
}
