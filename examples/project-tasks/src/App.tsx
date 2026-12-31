import { IAlert, IButton, IConfirm, IDrawer, IToast, IThemeSwitch, routeLinks } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { api } from './api'
import { AboutLinks } from './components/AboutLinks'
import { Sidebar } from './components/Sidebar'
import { MenuIcon } from './icons'
import { BASE } from './links'
import { clearLastScreen } from './notify'
import { askDemoReset } from './use-demo-reset'

const recoveredAtStart = api.takeRecovered()

/** The frame of every screen: navigation at the side, or behind a menu button on a small screen. */
export function App() {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  /** Changes when the demo data or the simulated server changes, so the screen loads again. */
  const [generation, setGeneration] = useState(0)
  const navigate = useNavigate()

  const main = useRef<HTMLElement>(null)
  const last = useRef(pathname)
  useEffect(() => {
    if (last.current === pathname) return
    last.current = pathname
    // What was said about the last screen is not left over the next one.
    clearLastScreen()
    setMenuOpen(false)
    scrollTo(0, 0)
    // A new screen starts at its content, so the keyboard and a screen reader do not stay in the navigation.
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  function changed() {
    setGeneration((n) => n + 1)
    setMenuOpen(false)
  }

  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      <IDrawer open={menuOpen} placement="left" title="Project Tasks" width={288} onClose={() => setMenuOpen(false)}>
        <Sidebar className="h-full" onNavigate={() => setMenuOpen(false)} onChanged={changed} />
      </IDrawer>

      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside aria-label="Sidebar" className="sticky top-0 h-dvh flex-col gap-4 overflow-y-auto border-r border-border bg-surface p-4 max-lg:hidden lg:flex">
          <div className="flex items-center justify-between pl-3">
            <p className="font-semibold">Project Tasks</p>
            <IThemeSwitch variant="toggle" />
          </div>
          <Sidebar className="flex-1" onChanged={changed} />
        </aside>

        <div>
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-surface px-2 sm:px-4 lg:hidden">
            <IButton variant="text" icon={MenuIcon} aria-label="Open menu" onClick={() => setMenuOpen(true)} />
            <p className="mr-auto font-semibold">Project Tasks</p>
            <IThemeSwitch variant="toggle" />
          </header>

          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <main ref={main} id="main" tabIndex={-1} className="outline-none" onClick={routeLinks(navigate, { base: BASE })}>
              {recoveredAtStart && (
                <IAlert variant="warning" dismissible className="mb-4">
                  The saved data was damaged and has been replaced with the demo data.
                </IAlert>
              )}
              {!api.persistent && (
                <IAlert variant="warning" className="mb-4">
                  Changes are not kept: this browser does not allow storage.
                </IAlert>
              )}
              <Outlet key={`${pathname}:${generation}`} />
            </main>

            <footer className="mt-8 space-y-3 border-t border-border pt-4 text-sm text-ink-muted">
              <p>Demonstration with invented data. Nothing leaves this browser.</p>
              {/* A wide screen has these in the sidebar; on a phone they would be behind the menu. */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3 lg:hidden">
                <IButton size="sm" className="min-h-9" onClick={() => askDemoReset(changed)}>
                  Reset demo data
                </IButton>
                <AboutLinks />
              </div>
            </footer>
          </div>
        </div>
      </div>

      <IToast />
      <IConfirm />
    </>
  )
}
