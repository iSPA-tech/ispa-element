import type { ReactNode } from 'react'

/** The frame around a table. It clips the header to the corners and hides the line under the last row. */
export const TablePanel = ({ children }: { children: ReactNode }) => (
  <div className="overflow-hidden rounded-lg border border-border bg-surface">
    <div className="-mb-px">{children}</div>
  </div>
)
