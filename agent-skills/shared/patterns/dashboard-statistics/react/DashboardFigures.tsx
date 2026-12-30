// Figures that each load, fail and retry on their own, and open the list they count.
import { IButton, IStatTile } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Figure = { key: string; label: string; href: string; load: (signal: AbortSignal) => Promise<number> }

function Tile({ figure }: { figure: Figure }) {
  const [attempt, setAttempt] = useState(0)
  const [found, setFound] = useState<{ state: 'loading' | 'failed' | 'ready'; value: number }>({ state: 'loading', value: 0 })
  const root = useRef<HTMLLIElement>(null)
  const retried = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    setFound({ state: 'loading', value: 0 })
    figure.load(controller.signal).then(
      (value) => controller.signal.aborted || setFound({ state: 'ready', value }),
      () => controller.signal.aborted || setFound({ state: 'failed', value: 0 }),
    )
    return () => controller.abort()
  }, [figure, attempt])

  // The Retry button goes away, so the focus moves to the tile that took its place.
  useEffect(() => {
    if (!retried.current || found.state === 'loading') return
    retried.current = false
    root.current?.querySelector<HTMLElement>('a, button')?.focus()
  }, [found])

  return (
    <li ref={root} className="grid min-w-0">
      {found.state === 'failed' ? (
        <div className="flex flex-col items-start gap-2 rounded-lg border border-border bg-surface p-4 text-sm">
          <p className="text-ink-muted">{figure.label}</p>
          <p role="alert" className="text-danger-ink">
            This figure did not load.
          </p>
          <IButton
            size="sm"
            aria-label={`Retry ${figure.label}`}
            onClick={() => {
              retried.current = true
              setAttempt((n) => n + 1)
            }}
          >
            Retry
          </IButton>
        </div>
      ) : (
        <IStatTile label={figure.label} value={found.value} href={figure.href} loading={found.state === 'loading'} compact={false} />
      )}
    </li>
  )
}

export default function DashboardFigures({ figures }: { figures: Figure[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-lg font-semibold">Overview</h1>
      <ul className="grid gap-3 sm:grid-cols-2">
        {figures.map((figure) => (
          <Tile key={figure.key} figure={figure} />
        ))}
      </ul>
    </section>
  )
}
