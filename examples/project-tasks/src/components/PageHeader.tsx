import type { ReactNode } from 'react'

/** The title of a screen with its actions. The library has no page header component. */
export function PageHeader({ title, note, before, children }: { title: string; /** One line under the title. */ note?: ReactNode; /** In front of the title, such as a reference. */ before?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
      <div className="min-w-0 flex-1 basis-40">
        {before && <p className="text-sm font-medium text-ink-muted tabular-nums">{before}</p>}
        <h1 className="text-2xl font-semibold wrap-anywhere">{title}</h1>
        {note && <p className="mt-1 text-sm text-ink-muted">{note}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </div>
  )
}
