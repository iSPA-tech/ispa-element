import '@ispa-tech/element-css/action-bar.css'
import { IActionBar } from '@ispa-tech/element-react'
import { useState } from 'react'

const rows = ['Annual report.pdf', 'Brand guidelines.pdf', 'Price list.xlsx']

export default function ActionBarBasic() {
  const [picked, setPicked] = useState<string[]>([])
  return (
    <div className="grid gap-3 p-6 pb-28">
      <p className="text-sm/6 text-ink-muted">Pick one or more files and a bar with the next steps appears at the bottom.</p>
      <ul className="grid gap-2">
        {rows.map((row) => (
          <li key={row}>
            <label className="flex items-center gap-3 text-sm text-ink">
              <input
                type="checkbox"
                checked={picked.includes(row)}
                onChange={(event) => setPicked(event.target.checked ? [...picked, row] : picked.filter((other) => other !== row))}
                className="size-4 rounded border-border-strong accent-primary"
              />
              {row}
            </label>
          </li>
        ))}
      </ul>
      <IActionBar
        open={picked.length > 0}
        variant="bulk"
        count={picked.length}
        data-testid="bar"
        actions={
          <>
            <button type="button" className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-on-primary">Download</button>
            <button type="button" className="rounded-md px-3 py-1.5 text-sm font-medium text-ink inset-ring inset-ring-border-strong" onClick={() => setPicked([])}>Clear</button>
          </>
        }
      />
    </div>
  )
}
