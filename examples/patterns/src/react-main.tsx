import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { demo } from './demos'
import './setup'
import './react.css'

const files = import.meta.glob('../../../agent-skills/shared/patterns/*/react/*.tsx', { eager: true, import: 'default' })
const { file, props, rows, note } = demo('react')
const sample = rows && (() => (
  <table className="w-full text-sm">
    <tbody>
      {rows.map((row) => (
        <tr key={row[0]} className="border-b border-border">
          {row.map((cell) => (
            <td key={cell} className="py-2 pe-3">{cell}</td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
))
const Pattern = files[file] as ComponentType<any>

const root = createRoot(document.getElementById('app')!)
// For the tests of what a pattern stops when it leaves the page.
Object.assign(window, { unmount: () => root.unmount() })

root.render(
  <StrictMode>
    <div className="flex flex-col gap-4">
      {note && <p className="text-sm text-ink-muted">{note}</p>}
      {props.map((each, i) => (
        <Pattern key={i} {...each}>{sample}</Pattern>
      ))}
    </div>
  </StrictMode>,
)
