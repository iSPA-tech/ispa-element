// The frame of an admin page: a side menu that becomes a drawer on narrow screens, a skip link and a focused heading.
import { IButton, IDrawer } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Item = { key: string; label: string; href: string }

const link =
  'block rounded-md px-3 py-2 text-sm text-ink hover:bg-surface-hover aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold'

export default function AdminPage({ items, start }: { items: Item[]; start: string }) {
  const [current, setCurrent] = useState(start)
  const [open, setOpen] = useState(false)
  const content = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const chosen = useRef(false)
  const title = items.find((i) => i.key === current)?.label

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
        <span className="font-semibold">Acme Admin</span>
      </header>
      <div className="flex">
        <nav aria-label="Main" className="hidden w-60 shrink-0 border-e border-border p-3 lg:block">
          {menu}
        </nav>
        <main id="content" ref={content} tabIndex={-1} className="min-w-0 flex-1 p-4">
          <h1 ref={heading} tabIndex={-1} className="rounded-md text-xl font-semibold">
            {title}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">The content of {title} goes here.</p>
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
