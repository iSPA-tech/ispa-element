import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { demo } from './demos'
import './setup'
import './react.css'

const files = import.meta.glob('../../../agent-skills/shared/patterns/*/react/*.tsx', { eager: true, import: 'default' })
const { file, props } = demo('react')
const Pattern = files[file] as ComponentType<any>

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <div className="flex flex-col gap-4">
      {props.map((each, i) => (
        <Pattern key={i} {...each} />
      ))}
    </div>
  </StrictMode>,
)
