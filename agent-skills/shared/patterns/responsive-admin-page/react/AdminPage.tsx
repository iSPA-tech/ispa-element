// The frame of an admin page: a side menu that folds away (a drawer on narrow screens), breadcrumb, page heading with its actions,
// a skip link and focus on the heading after a choice.
import { IBreadcrumb, IButton, IDrawer } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'

/** `actions` are the buttons of the page, the first one primary. */
type Item = { key: string; label: string; href: string; actions?: string[] }

const link =
  'block rounded-md px-3 py-2 text-sm text-ink hover:bg-surface-hover aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold'

// Remembered on this device. A private window can refuse storage: the menu then starts open.
const KEY = 'admin-sidebar'
const stored = () => {
  try {
    return localStorage.getItem(KEY) === 'closed'
  } catch {
    return false
  }
}

type Props = {
  items: Item[]
  start: string
  appName?: string
  onAction?: (page: string, action: string) => void
  children?: (page: Item) => ReactNode
}

export default function AdminPage({ items, start, appName = 'Acme Admin', onAction, children }: Props) {
  const [current, setCurrent] = useState(start)
  const [open, setOpen] = useState(false)
  const content = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const chosen = useRef(false)
  const [collapsed, setCollapsed] = useState(stored)
  const page = items.find((i) => i.key === current) ?? items[0]!
  const home = items[0]!
  // Home, then this page. Deeper pages add their parents here.
  const trail = page === home ? [{ label: home.label }] : [{ label: home.label, href: home.href }, { label: page.label }]

  function fold() {
    setCollapsed(!collapsed)
    try {
      localStorage.setItem(KEY, collapsed ? 'open' : 'closed')
    } catch {}
  }

  /** A crumb is an ordinary link: keep the current page in step with it. */
  function followed(event: MouseEvent) {
    const href = (event.target as Element).closest('a')?.getAttribute('href')
    const item = items.find((i) => i.href === href)
    if (item) choose(item)
  }

  function choose(item: Item) {
    setCurrent(item.key)
    if (!open) return heading.current?.focus()
    chosen.current = true
    setOpen(false)
  }

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 64rem)')
    const widened = () => wide.matches && setOpen(false)
    wide.addEventListener('change', widened)
    return () => wide.removeEventListener('change', widened)
  }, [])

  const menu = (
    <ul className="flex flex-col gap-1">
      {items.map((item) => (
        <li key={item.key}>
          <a href={item.href} className={link} aria-current={item.key === current ? 'page' : undefined} onClick={() => choose(item)}>
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <a
        href="#content"
        className="sr-only rounded-md bg-surface focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-10 focus:px-3 focus:py-2"
        onClick={(event) => {
          event.preventDefault()
          content.current?.focus()
        }}
      >
        Skip to content
      </a>
      <header className="flex items-center gap-3 border-b border-border bg-surface p-3">
        <IButton className="lg:hidden" aria-expanded={open} onClick={() => setOpen(true)}>
          Menu
        </IButton>
        <span className="hidden lg:block">
          <IButton aria-expanded={!collapsed} aria-controls="sidebar" onClick={fold}>
            {collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          </IButton>
        </span>
        <span className="font-semibold">{appName}</span>
      </header>
      <div className="flex">
        <nav id="sidebar" aria-label="Main" hidden={collapsed} className="hidden w-56 shrink-0 border-e border-border p-3 lg:block">
          {menu}
        </nav>
        <main id="content" ref={content} tabIndex={-1} className="min-w-0 flex-1 p-4">
          {trail.length > 1 && (
            <div className="mb-2" onClick={followed}>
              <IBreadcrumb items={trail} />
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 ref={heading} tabIndex={-1} className="rounded-md text-xl font-semibold">
              {page.label}
            </h1>
            {page.actions?.length ? (
              <div role="group" aria-label="Page actions" className="flex flex-wrap gap-2">
                {page.actions.map((action, i) => (
                  <IButton key={action} variant={i ? 'default' : 'primary'} onClick={() => onAction?.(page.key, action)}>
                    {action}
                  </IButton>
                ))}
              </div>
            ) : null}
          </div>
          <div className="mt-4">{children ? children(page) : <p className="text-sm text-ink-muted">The content of {page.label} goes here.</p>}</div>
        </main>
      </div>
      <IDrawer
        open={open}
        title="Menu"
        placement="left"
        width="min(18rem, 85vw)"
        destroyOnClose
        onClose={() => setOpen(false)}
        // After the drawer has given the focus back, so that the heading keeps it.
        onAfterOpenChange={(shown) => {
          if (shown || !chosen.current) return
          chosen.current = false
          heading.current?.focus()
        }}
      >
        <nav aria-label="Main">{menu}</nav>
      </IDrawer>
    </div>
  )
}
